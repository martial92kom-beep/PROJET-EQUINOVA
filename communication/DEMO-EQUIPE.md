# Présenter le prototype à l’équipe

## Sur ton ordinateur

Tout le code est déjà enregistré dans ce dossier. Dans VS Code : Fichier → Enregistrer tout. Conserve ce dossier complet ; `.env` contient ta clé Azure locale.

Dans Terminal → Nouveau terminal, depuis ce dossier :

```powershell
npm run dev
```

Laisse le terminal ouvert et ouvre l’adresse `Local:` affichée. Internet est nécessaire pour Azure Speech. Autorise le microphone dans le navigateur. Pour arrêter : Ctrl+C dans le terminal. Il n’est pas nécessaire de recréer la ressource Azure demain.

## Démonstration de 3 minutes

1. Mode automatique : « Où se trouve CRX ? ». Montrer la transcription, la ponctuation ajustée et le score de confiance Azure.
   Cliquer sur Parler puis parler dès le clic. Au premier essai seulement, autoriser d’abord le microphone si le navigateur le demande. Le début de la phrase est conservé pendant la connexion Azure.
2. Parler en anglais : « Where is CRX? ». Montrer le changement de langue.
3. Ouvrir le clavier, le déplacer par sa barre et corriger une question. Montrer les accents.
4. Dire « Où se trouve la bibliothèque Morisset ? » et vérifier le nom dans la phrase. Ouvrir le petit badge de confiance pour consulter le texte brut si nécessaire.
5. Ouvrir `/test-voix.html`, choisir entre la voix masculine plus grave et cartoon et la voix féminine énergique et accueillante, puis essayer le message d’accueil en français et en anglais, ainsi que les boutons Lire et Arrêter.

Le score est une confiance du moteur, pas un taux mesuré de mots corrects. Les erreurs restent possibles. La carte compacte ne contient pas le chatbot universitaire ni l’avatar ; l’application de l’équipe gère les réponses et la conservation de la conversation. Ne pas afficher `.env` pendant un partage d’écran.

Pour essayer la réponse vocale, ouvrir `/test-voix.html` à la même adresse que le prototype. Le profil de mascotte par défaut est masculin, plus grave et cartoon. Un profil féminin énergique et accueillant est également disponible. Choisir Français ou English puis cliquer sur « Afficher et lire ». Un texte au choix peut remplacer le message d’accueil. Le texte reste écrit et peut être relu ou interrompu. La personne chargée de réunir les sous-systèmes trouvera le contrat d’entrée et de sortie dans le README. Tu peux remettre et présenter ce prototype Communication seul.

## Partager le code avec l’équipe

Utiliser l’archive `communication-mise-a-jour.zip`. Elle contient le dossier `communication`, le code, la liste exacte des dépendances et `.env.example`. Elle exclut `.env`, `node_modules` et les fichiers compilés. La réponse écrite est limitée à environ six lignes avec un défilement intérieur ; la lecture vocale conserve le texte complet.

Sur un autre ordinateur : installer Node.js 24 LTS, extraire l’archive, ouvrir son dossier dans VS Code, puis :

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Le clavier fonctionne immédiatement. Pour la voix, configurer les identifiants d’une ressource Azure Speech autorisée dans `.env`, puis redémarrer `npm run dev`. Ne pas envoyer de clé dans une conversation d’équipe ou un dépôt Git. Pour la démonstration de demain, le plus simple est d’utiliser ton ordinateur déjà configuré.

## Vérifications techniques

```powershell
npm run build
npm test
```

Le README détaille les fonctionnalités et leurs limites.
