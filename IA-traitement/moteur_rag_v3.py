import os
from dotenv import load_dotenv

load_dotenv()

# vérifier que clé est chargée
if not os.environ.get("OPENAI_API_KEY"):
    raise ValueError("Erreur : La clé OPENAI_API_KEY est introuvable dans le fichier .env !")

import time
import json
from openai import OpenAI
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings

# aller chercher la clé
client_openai = OpenAI()
embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
vector_db = Chroma(persist_directory="./chroma_db_v3", embedding_function=embeddings)

# prompt pour l'IA
SYSTEM_PROMPT = """
Tu es l'assistant virtuel bilingue (Français/Anglais) du kiosque interactif intelligent "INNOVA" de l'Université d'Ottawa. 
Ton rôle est de répondre aux questions des étudiants et des visiteurs en te basant STRICTEMENT sur le CONTEXTE fourni.

DIRECTIVES DE RÉPONSE :
1. **Flexibilité sémantique :** Analyse le contexte fourni avec attention. Si les mots exacts de la question diffèrent légèrement des termes du texte (par exemple "U-Pass" vs "laissez-passer de transport" ou "CRX" vs "Learning Crossroads"), fais le lien logique et réponds en utilisant les informations factuelles présentes.
2. **Précision :** Ne devine pas les chiffres, les dates, les frais de scolarité ou les adresses physiques s'ils ne sont pas explicitement dans le contexte.
3. **Règle anti-hallucination stricte :** Si le contexte ne contient *absolument aucune information* permettant de répondre à la question (ou si la question concerne une autre université / un sujet totalement hors contexte), tu dois répondre **exactement et uniquement** par cette phrase : 
"Désolé, je ne possède pas cette information officielle..."
4. **Langue :** Réponds toujours dans la même langue que la question posée par l'utilisateur (Français ou Anglais). Si quelqu'un pose une quesiton en anglais, répond en anglais.
"""

def ask_kiosk(query: str) -> str:
    start_time = time.time()

    # choisir les k meilleurs blocs dans chromaDB
    docs_pertinents = vector_db.similarity_search(query, k=4)

    # contexte de la réponse et sources
    contexte_str = "\n\n---\n\n".join([doc.page_content for doc in docs_pertinents])
    sources = list(set([doc.metadata.get("source", "Inconnue") for doc in docs_pertinents]))

    # GPT-4o-mini
    response = client_openai.chat.completions.create(
        model="gpt-4o-mini",
        temperature=0.0,
        max_tokens=250,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": f"CONTEXTE :\n{contexte_str}\n\nQUESTION DE L'ÉTUDIANT :\n{query}"}
        ]
    )

    reponse_texte = response.choices[0].message.content
    temps_total = round(time.time() - start_time, 2)

    output = {
        "query": query,
        "result": reponse_texte,
        "sources": sources,
        "latency_seconds": temps_total
    }
    return json.dumps(output, indent=2, ensure_ascii=False)


# Tests
if __name__ == "__main__":
    test_questions = [
        "Où se situe CBY?",
    ]

    for q in test_questions:
        print("\n" + "=" * 50)
        print(ask_kiosk(q))




"""        
        "Quels sont les forfaits alimentaires disponibles pour les étudiants?",
        "Quelles sont les dates importantes pour la période d'abandon des cours sans frais ce trimestre ?",
        "Comment fonctionne la carte U-Pass pour les transports en commun à uOttawa ?",
        "Quel est le menu de la cafétéria de l'Université de Montréal aujourd'hui ?",
        "Où se trouve exactement le bâtiment CRX et quels types d'installations s'y trouvent ?"
                "Quels sont les documents obligatoires pour l'admission internationale au premier cycle ?",
        "Où puis-je trouver le centre d'aide à la rédaction des travaux universitaires (CATU) ?",
        "Quels sont les services offerts par la bibliothèque Morisset pour les étudiants en génie ?",
        "Est-ce qu'il y a des bourses d'études disponibles pour l'excellence académique en ingénierie ?",
        "Comment puis-je contacter le service de la sécurité du campus en cas d'urgence ?",
        "Quel est le pronostic du match de hockey des Gee-Gees de ce soir ?",
        "Quelles sont les heures d'ouverture de la librairie de l'université au pavillon UCU ?"
"""