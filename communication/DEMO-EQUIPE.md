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
2. Parler en anglais : « Where is CRX? ». Montrer le changement de langue.
3. Ouvrir le clavier, le déplacer par sa barre et corriger une question. Montrer les accents.
4. Envoyer une question, puis exporter les messages JSON.
5. Expliquer le point d’intégration `innova:message` dans `src/main.tsx` : texte, langue, mode de saisie et date.

Le score est une confiance du moteur, pas un taux mesuré de mots corrects. Les erreurs restent possibles. Le prototype ne contient pas encore le chatbot universitaire, l’avatar ni les réponses. L’export concerne seulement les messages saisis. Ne pas afficher `.env` pendant un partage d’écran.

## Partager le code avec l’équipe

Utiliser l’archive `innova-communication-equipe.zip`. Elle contient le code, la liste exacte des dépendances et `.env.example`. Elle exclut `.env`, `node_modules` et les fichiers compilés.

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
node tests/formatTranscript.test.ts
```

Le README détaille les fonctionnalités et leurs limites.
