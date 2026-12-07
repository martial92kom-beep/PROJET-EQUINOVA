_# EquiNOVA (uOttawa X Innova)

Holographic AI chatbot for the University of Ottawa campus. A friendly
animated mascot answers campus questions in French and English. Chatbot holographique doté d’une intelligence artificielle pour le campus de l’Université d’Ottawa. Une mascotte animée et sympathique répond aux questions concernant le campus, en français et en anglais.
Projet réalisé dans le cadre du cours GNG 1503 (Génie de la conception).

## Structure du projet

| Dossier | Rôle | Fichiers principaux |
|---|---|---|
| `affichage/` | Écran de veille (mascotte endormie, transition au clic) | `index.html`, `style.css`, `script.js`, `index.js`, `sleeping-avatar.glb`, `img/` |
| `interface-utilisateur/` | Écran principal : avatar animé, minuteur, SOS, code QR, accès rapide, langue | `index.html`, `style.css`, `all.js`, `langue.js`, `LiensAccessRapide.html`, avatars `.glb` (idle, wave, pushup, talking; rouge et vert) |
| `personalisation/` | Écran de choix d'avatar (rouge ou vert) | `index.html`, `index.js`, `avatar-red/green-animate.glb`, `still-avatar-red/green.glb` |
| `communication/` | Questions par clavier et microphone, réponses parlées | `server.mjs`, `speech-token.mjs`, `src/`, `public/`, `tests/`, `test-voix.html`, `package.json`, `vite.config.ts` |
| `IA-Traitement/` | Cerveau du chatbot (Python) : [recherche dans la base de connaissances du campus] | `api.py`, `ingestion_v3.py`, `moteur_rag_v3.py`, `data/`, `requirements.txt` |

## Logiciels requis
- VS Code
- Node.js [version] (pour `communication/`)
- Python [version] (pour `IA-Traitement/`)
- Blender (pour modifier les animations des fichiers .glb)
- Navigateur web récent (Chrome recommandé)

## Installation et exécution

**IA-Traitement (Python)**
1. `cd IA-Traitement`
2. `pip install -r requirements.txt`
3. Ajouter les documents du campus dans `data/`, puis lancer `ingestion_v3.py` [confirmer l'ordre]
4. Démarrer l'API : `python api.py` [confirmer la commande]

**Communication (Node)**
1. `cd communication`
2. `npm install`
3. Copier `.env.example` en `.env` et y inscrire vos clés [ne jamais publier `.env`]
4. `npm run dev` [confirmer]

**Interface**
Ouvrir `affichage/index.html` dans le navigateur (écran de veille), qui mène à l'écran principal.

## Outils utilisés pour les ressources
Gemini (rendus 2D), Meshy (modèle 3D et rigging), Blender (animations),
Canva (écran de veille).

## Équipe
Mariem Jouini, Félix Desrosiers, Estelle Kana, Jad Regragui, Martial Kom, Thomas Van Marle
