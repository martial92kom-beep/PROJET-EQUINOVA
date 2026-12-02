# Campus 3D — trajets depuis le CRX

La borne se trouve au CRX, selon l’équipe. Une question de localisation ouvre automatiquement le trajet dans la zone existante de l’avatar, sans agrandir la boîte.

## Expérience

- Maquette 3D interactive fondée sur 2 846 contours de bâtiments OpenStreetMap et 3 259 positions d’arbres cartographiées. Les hauteurs sont indicatives : ce modèle stylisé ne représente pas une photogrammétrie.
- 45 destinations possèdent un trajet local depuis un point d’approche du CRX, dont STEM, SITE, Desmarais, Morisset, Tabaret, les résidences et GSD.
- CRX est vert, le bâtiment recherché bordeaux et le chemin turquoise. Un repère parcourt les segments du réseau piéton : les virages sont conservés, sans ligne droite inventée entre bâtiments.
- La distance est mesurée sur le chemin cartographié, la durée estimée à 75 m/minute. Les arrivées correspondent à un passage cartographié près du bâtiment ; les portes exactes n’ont pas été relevées. Les escaliers sont indiqués. Le trajet n’est pas certifié accessible.
- L’animation est un aperçu, sans géolocalisation ni suivi du visiteur. On peut tourner la carte, zoomer, recentrer, mettre en pause ou rejouer. La boussole suit la rotation ; la préférence de réduction des mouvements est respectée.
- Le bouton Retour est en bas à gauche dans une barre fixe, avec une hauteur minimale de 48 px. Toutes les autres commandes sont aussi dans la partie basse. Échap permet également de revenir.
- La question et sa réponse écrite/vocale sont conservées au retour. L’iframe de Communication reste la même.
- Les codes des bâtiments voisins ne sont affichés qu’une fois par bâtiment, y compris pour les complexes ayant plusieurs empreintes. Les étiquettes restent mesurables lorsqu’elles sont masquées, afin d’éviter le clignotement. Leur position tient compte des autres noms, des bords de l’écran et des commandes ; les repères décalés conservent un trait de rattachement. Les points d’ancrage sont placés à l’intérieur des empreintes, même lorsqu’elles sont concaves.
- Le bouton 2D retrouve la carte Google Maps intégrée, avec les rues et l’itinéraire piéton depuis le CRX, selon la préférence de l’équipe. Le bouton 3D revient à la maquette existante. Retour reste en bas à gauche, dans la même boîte.
- Google Maps sert aussi de secours si le rendu 3D échoue ou si le modèle manque : 740, CEL, LABO, ODL ou RGN. Les commandes et messages natifs de cette vue 2D, dont l’aide Ctrl + molette, restent gérés par Google. La reconnaissance garde les 50 entrées FR/EN.

## Installation

Après récupération des changements, dans communication :

    npm install
    npm run dev

Three.js est la seule nouvelle dépendance d’exécution. Les types Three.js servent à la compilation. Le moteur et les données 3D sont servis localement ; aucune nouvelle clé API n’est nécessaire. Les services IA et vocaux conservent leur configuration locale.

## Raccord minimal à l’interface principale

Ajouter une seule ligne après le script all.js, avant la fermeture du body, dans le fichier ACTUEL de l’équipe interface-utilisateur/index.html :

    <script type="module" src="../communication/public/kiosk-route-bridge.js"></script>

Si elle existe déjà, ne pas la dupliquer. Ne pas remplacer tout index.html par une ancienne copie. Le raccord est dans Communication ; il valide la fenêtre et l’origine locale, couvre uniquement les limites visibles de la zone avatar et restaure le cadre d’origine au retour ou au rechargement.

## Données et sources

Les données dérivées et leur licence sont incluses dans public/campus3d. Licence ODbL 1.0, attribution © OpenStreetMap contributors. Les empreintes, passages et arbres viennent d’extraits bornés téléchargés le 1er décembre 2026. Les codes sont ceux du catalogue de l’équipe. GSD est associé à l’adresse officielle 601 Cumberland, malgré l’ancien code court OSM GSS.

- OpenStreetMap : https://www.openstreetmap.org/copyright
- Licence : https://opendatacommons.org/licenses/odbl/1-0/
- Catalogue officiel : https://www.uottawa.ca/about-us/administration-services/facilities/campus-maps
- Inventaire officiel pour GSD : https://www.uottawa.ca/about-us/sites/g/files/bhrskd336/files/2024-11/Building%20list%20_September%202024.pdf
- Moteur 3D : https://threejs.org/docs/
- Format Google Maps : https://developers.google.com/maps/documentation/urls/get-started

## Vérification

Tests : noms/codes des 50 entrées, 45 itinéraires sur les segments OSM, distances, virages, départ CRX, destination CRX et repli pour un campus éloigné. Essais dans le prototype complet : STEM, Desmarais, changement 3D/2D, commandes basses, absence de débordement et retour au cadre de 225 px avec la question conservée et la même iframe. Le 2 décembre 2026, la carte Google Maps 2D a été rétablie à la demande de l’équipe ; le moteur, les données et le rendu 3D ont été conservés.

Correction des étiquettes du 2 décembre 2026 : tests sur les doublons, les empreintes concaves, les repères proches, les noms aux bords de l’écran et les zones occupées par les commandes. Vérification visuelle du trajet CRX vers DMS, avant et après zoom : aucun doublon, nom coupé ou chevauchement ; les noms masqués conservent leur largeur et l’ensemble visible reste stable entre deux observations.
