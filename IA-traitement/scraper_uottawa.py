import os
import time
import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin, urlparse


SECTIONS_CLES = {
    # facultés
    "genie": "https://www.uottawa.ca/faculte-genie",
    "sciences": "https://www.uottawa.ca/faculte-sciences",
    "arts": "https://www.uottawa.ca/faculte-arts",
    "sciences_sociales": "https://www.uottawa.ca/faculte-sciences-sociales",
    "telfer": "https://telfer.uottawa.ca/fr",
    "droit": "https://www.uottawa.ca/faculte-droit",
    "sante": "https://www.uottawa.ca/faculte-sante",
    "education": "https://www.uottawa.ca/faculte-education",
    "medecine": "https://www.uottawa.ca/faculte-medecine",

    # études, admissions et administration
    "etudes_infoservice": "https://www.uottawa.ca/etudes",
    "admissions": "https://www.uottawa.ca/etudes/admissions",
    "inscription_cours": "https://www.uottawa.ca/etudes/inscription-cours",
    "calendrier_dates": "https://www.uottawa.ca/etudes/dates-importantes",
    "bourses_aide": "https://www.uottawa.ca/etudes/droits-scolarite-aide-financiere",
    "reglements": "https://www.uottawa.ca/a-propos/politiques-reglements",

    # campus et vie étudiante
    "vie_campus": "https://www.uottawa.ca/vie-campus",
    "bibliotheque": "https://www.uottawa.ca/bibliotheque",
    "logement": "https://www.uottawa.ca/vie-campus/logement",
    "sports_rec": "https://www.uottawa.ca/vie-campus/sport-recreation",
    "sante_mieux_etre": "https://www.uottawa.ca/vie-campus/sante-mieux-etre",
    "carriere_coop": "https://www.uottawa.ca/etudes/developpement-carriere",
    "recherche": "https://www.uottawa.ca/recherche-innovation"
}

DOSSIER_DATA = "data/web_uottawa"
MAX_PAGES_PAR_SECTION = 20  # Jusqu'à 20 pages par rubrique (~400 pages riches au total)
EXTENSIONS_IGNOREES = (".pdf", ".jpg", ".jpeg", ".png", ".zip", ".mp4", ".docx", ".xlsx")


def nettoyer_texte(soup):
    """Supprime les balises inutiles et filtre les miettes de navigation."""
    for element in soup(["script", "style", "nav", "footer", "header", "aside", "form", "noscript"]):
        element.decompose()

    lignes = [ligne.strip() for ligne in soup.get_text(separator='\n').splitlines()]
    # garder que les lignes contenant de vraies phrases/informations (> 25 caractères)
    lignes_propres = [l for l in lignes if len(l) > 25]
    return "\n".join(lignes_propres)


def url_est_valide(href, domaine_autorise):

    parsed = urlparse(href)
    if domaine_autorise not in parsed.netloc:
        return False
    if "#" in href or "mailto:" in href or "tel:" in href:
        return False
    if parsed.path.lower().endswith(EXTENSIONS_IGNOREES):
        return False
    return True


def scraper_section(nom_section, url_depart, urls_globales_visitees):
    print(f"\n--- Exploration : {nom_section.upper()} ---")
    dossier_section = os.path.join(DOSSIER_DATA, nom_section)
    os.makedirs(dossier_section, exist_ok=True)

    urls_a_visiter = [url_depart]
    pages_collectees = 0
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    }

    while urls_a_visiter and pages_collectees < MAX_PAGES_PAR_SECTION:
        url_courante = urls_a_visiter.pop(0)
        if url_courante in urls_globales_visitees:
            continue

        try:
            response = requests.get(url_courante, headers=headers, timeout=10)
            response.raise_for_status()
            urls_globales_visitees.add(url_courante)

            soup = BeautifulSoup(response.text, 'html.parser')

            # Récupération des sous-liens internes
            for lien in soup.find_all('a', href=True):
                href = urljoin(url_courante, lien['href']).split("?")[0]  # Nettoie les paramètres d'URL
                if url_est_valide(href, "uottawa.ca") and href not in urls_globales_visitees:
                    if href not in urls_a_visiter:
                        urls_a_visiter.append(href)

            # Extraction et sauvegarde
            texte_propre = nettoyer_texte(soup)
            if len(texte_propre) > 250:
                nom_fichier = urlparse(url_courante).path.strip("/").replace("/", "_") or "index"
                # Limite la longueur du nom de fichier pour éviter les erreurs Windows (MAX_PATH)
                nom_fichier = nom_fichier[:120]
                chemin_fichier = os.path.join(dossier_section, f"{nom_fichier}.txt")

                with open(chemin_fichier, "w", encoding="utf-8") as f:
                    f.write(f"RUBRIQUE: {nom_section}\n")
                    f.write(f"SOURCE URL: {url_courante}\n\n")
                    f.write(texte_propre)

                pages_collectees += 1
                print(f"  [{pages_collectees}/{MAX_PAGES_PAR_SECTION}] OK -> {url_courante}")

            time.sleep(0.3)  # Pause de courtoisie anti-blocage

        except Exception as e:
            print(f"  [Ignoré] {url_courante} ({e})")

    return pages_collectees


if __name__ == "__main__":
    print("Démarrage du web-scraping global de l'Université d'Ottawa...")
    debut = time.time()

    urls_globales_visitees = set()
    total_pages = 0

    for nom, url in SECTIONS_CLES.items():
        total_pages += scraper_section(nom, url, urls_globales_visitees)

    duree = round(time.time() - debut, 2)
    print("\n" + "=" * 50)
    print(f"Scraping terminé en {duree} secondes !")
    print(f"Total de pages uniques sauvegardées : {total_pages}")
    print(f"Emplacement : {os.path.abspath(DOSSIER_DATA)}")
    print("Prochaine étape : Lance 'ingestion_v3.py' pour mettre à jour ChromaDB.")
