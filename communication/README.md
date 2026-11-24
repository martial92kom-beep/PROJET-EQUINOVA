# INNOVA — module de communication

commandes pour tests:
cd "C:\Université\GNG 1503\PROJET-EQUINOVA\IA-Traitement"
py -m uvicorn api:app --reload --port 8000

cd "C:\Université\GNG 1503\PROJET-EQUINOVA\Communication"
npm run dev


Prototype local React + TypeScript. Clavier tactile déplaçable, saisie et correction, transcription Azure avec détection FR/EN à chaque prise de parole, export JSON des messages. Aucun chatbot ou avatar inclus.

## 1. Démarrer dans VS Code

Ouvrir ce dossier dans VS Code (Fichier → Ouvrir un dossier). Dans Terminal → Nouveau terminal :

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Ouvrir l’adresse locale affichée par Vite, généralement http://127.0.0.1:5173. Utiliser Edge ou Chrome, puis autoriser le microphone. Node.js 22.12+ ou 24 est recommandé. Le clavier fonctionne sans Azure.

## 2. Activer le microphone

Créer ou obtenir une ressource Azure AI Speech auprès de votre équipe ou de l’Université. Ce service nécessite Internet et peut être facturé : vérifier l’abonnement avant de l’activer.

Dans Azure, ouvrir la ressource Speech, puis « Keys and Endpoint / Clés et point de terminaison ». Copier une clé et la région exacte de cette ressource dans le fichier `.env` :

```dotenv
AZURE_SPEECH_KEY=remplacer_par_votre_cle
AZURE_SPEECH_REGION=remplacer_par_la_region_de_la_ressource
```

Ne pas ajouter de préfixe VITE_ à la clé. Ne pas partager `.env`, ni le commettre dans Git. Redémarrer le terminal de développement (Ctrl+C, puis npm run dev). La clé reste dans le serveur local ; le navigateur reçoit un jeton temporaire.

Appuyer sur Parler et poser une question. La reconnaissance s’arrête après l’énoncé ou un silence. Le texte provisoire est affiché séparément ; seul le résultat final est ajouté au champ. Arrêter annule l’énoncé en cours. Le mode automatique compare fr-CA et en-CA ; il choisit une de ces langues même pour une autre langue. Il ne détecte pas chaque mot d’une phrase mélangeant les deux langues. Le sélecteur permet de forcer une langue. Pour une saisie au clavier, choisir FR ou EN : aucune détection automatique du texte tapé n’est effectuée.

## 3. Vérifier les fonctions

La transcription vocale finale passe par `src/formatTranscript.ts` avant son ajout au champ. Des règles locales corrigent certains débuts coupés comme « Ou.se trouve », mettent CRX en majuscules et ajoutent un point d'interrogation aux formulations interrogatives couvertes en français/anglais. Ce n'est pas une correction grammaticale générale : certaines questions ne sont pas couvertes, et la ponctuation peut rester imparfaite. Les phrases multiples, URL et nombres décimaux sont préservés. Le texte saisi manuellement n'est pas transformé. La transcription brute Azure reste affichée sous le champ et le score de confiance porte sur celle-ci. Les mots mal entendus, par exemple « ces RX », ne sont pas automatiquement remplacés. Vérification des règles : `node tests/formatTranscript.test.ts`.

Après chaque transcription vocale finale, « Confiance de transcription » affiche le score Azure de la première hypothèse détaillée, arrondi en pourcentage. Il porte uniquement sur le dernier énoncé identifié dans le panneau, pas sur l'ensemble du champ si plusieurs énoncés ont été ajoutés. Un score absent ou invalide affiche « Non disponible ». Le panneau est effacé lors d'une nouvelle écoute, d'une modification manuelle, d'un effacement, de l'envoi ou d'une nouvelle session. Ce score n'est ni une fidélité mesurée, ni un pourcentage de mots corrects ; une mesure de fidélité nécessite une transcription de référence et une comparaison, par exemple par taux d'erreur de mots (WER). Le score n'est pas inclus dans l'export JSON des messages.

Le fichier `src/speechVocabulary.ts` fournit des indications lexicales à Azure (CRX, uOttawa, INNOVA et les noms français/anglais de l’Université). Elles augmentent la probabilité de reconnaissance de ces termes sans remplacer automatiquement les erreurs par un texte supposé. Leur effet doit être mesuré au microphone, en mode automatique et en langue forcée. Ajouter les autres sigles pertinents dans cette liste au fur et à mesure des essais.

- Ouvrir le clavier, taper et insérer un caractère au milieu d’une question, tester les accents, majuscules, espace et retour arrière.
- Déplacer la barre du clavier à la souris et au toucher. Vérifier les limites de l’écran et Recentrer.
- Parler en français, puis en anglais dans deux prises de parole. Vérifier la transcription et la langue obtenue. Refaire avec le sélecteur manuel.
- Envoyer une question. Vérifier son apparition dans les messages, puis exporter le JSON. L’export porte seulement sur les messages envoyés dans ce module, pas sur une conversation avec un chatbot.
- Tester un refus d’accès au microphone, une absence de connexion et une clé Azure manquante ou incorrecte.
- Tester au CRX, avec le vrai microphone et plusieurs voix. Mesurer les erreurs de transcription sur les mêmes phrases et les erreurs de détection de langue ; ne pas promettre une précision sans ces essais.

Les messages sont en mémoire du navigateur uniquement. Nouvelle session et le rechargement effacent l’historique local. L’export téléchargé reste sur l’appareil. Il faudra définir une politique de remise à zéro pour la borne publique. Pendant l’écoute, l’audio est envoyé à Azure ; ce prototype ne sauvegarde pas les fichiers audio localement. Vérifier les paramètres de la ressource Azure avant un déploiement avec de vrais usagers.

## 4. Brancher le chatbot de l’équipe

Dans `src/main.tsx`, la fonction `send()` émet :

```ts
window.addEventListener('innova:message', (event) => {
  const message = (event as CustomEvent).detail;
  // { text, language: 'fr' | 'en', inputMethod: 'voice' | 'keyboard', timestamp }
  // Envoyer message à votre API de chatbot ici.
});
```

Cet événement fonctionne dans la même page. Si le chatbot est une application distincte, remplacer l’émission par un appel HTTP à son API. Une correction au clavier classe le message comme `keyboard`, même si son texte provient initialement de la voix.

Le module de l’équipe doit gérer les réponses universitaires sourcées, l’avatar et l’export de la conversation complète. Le bouton Envoyer de cette version ajoute uniquement le message à la démonstration ; aucune réponse universitaire n’est générée.

## Vérification technique

```powershell
npm run build
npm run check:server
```

Le serveur `server.mjs` et le proxy Vite sont destinés au développement sur la machine locale, pas à un hébergement public. Pour une installation finale, prévoir un serveur avec contrôle d’accès, quotas et protection de l’accès aux jetons. `vite preview` seul ne lance pas le serveur vocal.

Documentation : https://learn.microsoft.com/azure/ai-services/speech-service/language-identification
