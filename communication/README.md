# INNOVA — communication bilingue

Module compact React et TypeScript : reconnaissance Azure Speech, lecture des réponses en français et en anglais, clavier tactile déplaçable et vocabulaire des 50 bâtiments fournis par l’équipe. La carte fait au maximum 640 pixels de large et environ 286 pixels de haut au repos sur ordinateur, avant réception d’une réponse. Elle s’adapte à la largeur disponible. Le chatbot et l’avatar du projet intégré restent des composants distincts.

L’historique « Messages envoyés », l’export local, « Nouvelle session », les messages de démonstration et le texte de transmission Azure ont été retirés de la carte. La confiance tient dans un petit badge ; le texte brut, sa restauration et les cas incertains restent accessibles en ouvrant ses détails. Le clavier apparaît seulement à la demande.

## Démarrer

Prérequis : Node.js 24, Chrome ou Edge et un microphone. Dans le terminal ouvert dans ce dossier :

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Ne pas recopier `.env.example` par-dessus un `.env` déjà configuré. Ouvrir l’adresse `Local:` affichée par Vite. Laisser le terminal ouvert. Le clavier fonctionne sans Azure ; la voix nécessite Internet.

Dans le fichier `.env` local, renseigner la clé et la région de la même ressource Azure Speech :

```dotenv
AZURE_SPEECH_KEY=la_cle_de_la_ressource_speech
AZURE_SPEECH_REGION=canadacentral
```

La clé OpenAI du chatbot ne remplace pas cette clé. Ne pas ajouter de préfixe VITE_ et ne pas partager `.env`. Après modification de `.env`, `server.mjs` ou `speech-token.mjs`, arrêter le serveur (Ctrl+C) puis relancer `npm run dev` depuis ce dossier. Le serveur conserve la clé et transmet seulement un jeton temporaire au navigateur.

## Les 50 bâtiments

`src/speechVocabulary.ts` contient la liste fournie par l’équipe, avec les noms FR/EN et les codes. Ce catalogue sert à reconnaître les noms ; ce n’est pas une source de réponses factuelles sur les bâtiments.

Pour chacune des 50 entrées, le vocabulaire Azure comprend le nom complet, les formes courtes pertinentes, le code, son épellation et une expression de localisation dans chaque langue. ATK et TBK sont traités séparément. Les noms accentués, les apostrophes et les traits d’union sont pris en compte. Les phases I et II des biosciences restent distinctes.

En langue imposée, les expressions sont filtrées pour cette langue. Les noms propres utilisables dans les deux langues sont conservés. Les orthographes incorrectes observées ne sont pas ajoutées à la liste Azure. Le poids du vocabulaire vaut 1,5 dans le profil technique. Un poids plus élevé peut favoriser à tort un bâtiment dans une phrase courante : comparer avant de retenir un réglage.

La liste priorisée contient 339 expressions en français, 336 en anglais et 490 en mode automatique, contre 794 auparavant pour ce dernier. Tous les noms FR/EN, codes et épellations des 50 bâtiments sont conservés ; les contextes redondants ont été retirés. Le plafond interne de 500 est un budget de latence du projet, pas la limite actuelle du service Azure. Les nouvelles sorties observées « bibliothèque Morrissey » sont corrigées vers Morisset, uniquement dans un contexte de bâtiment ; les noms de personnes restent intacts.

`src/buildingSuggestions.ts` harmonise les noms et les codes épelés. Il corrige aussi automatiquement les petites différences sur une destination suffisamment claire et nettement distincte des autres bâtiments. Ces règles de post-traitement sont communes aux 50 entrées. Le nom corrigé est intégré à la phrase ; le visiteur ne doit pas cliquer pour les cas clairs. Les correspondances trop proches, les mots ordinaires et les différences de phase restent à vérifier. Le texte brut et la possibilité de le restaurer sont conservés. Des exceptions protègent notamment « site web » et « arc en ciel ». Aucun nom absent du catalogue n’est inventé.

Les erreurs observées comme `serix`, `stheme` ou `steme` sont prises en compte dans les questions de localisation. Les variantes proches de Morisset, dont `Morriset` et `Morrisset`, sont intégrées directement à la phrase, avec ou sans « bibliothèque » / « Library ». Les formulations « C’est où… », « Comment rejoindre… », « Take me to… » et les noms prononcés seuls sont aussi pris en compte. Un mot ordinaire comme « système » ne devient pas automatiquement « STEM ». Les corrections automatiques ne constituent pas une nouvelle mesure de confiance : le score reste celui du résultat Azure brut.

La liste des bâtiments, les réglages techniques du microphone et le repère « CRX / COMMUNICATION » ont été retirés de l’interface à la demande de l’utilisateur. Le catalogue reste interne au programme et continue d’aider la reconnaissance.

## Capturer des phrases complètes

Le SDK utilise la reconnaissance continue pendant une prise de parole, limitée à 45 secondes. Les segments finaux reçus sont réunis au fur et à mesure, au lieu d’arrêter l’écoute au premier segment. Le délai initial sans parole est de 8 secondes. Azure segmente sur un silence de 500 ms ; l’application attend ensuite une pause supplémentaire de 1,2 seconde. La durée réelle dépend également de la latence du service.

Cliquer sur « Parler », puis parler : l’ouverture du microphone n’attend plus le jeton ni la connexion Azure. À la toute première utilisation, le navigateur doit toutefois autoriser le microphone avant de fournir du son. « Ouverture du micro » correspond à cette étape ; « Je vous écoute » apparaît au premier paquet réellement capturé.

Le traitement AudioWorklet et le jeton sont préparés à l’avance, sans ouvrir ni enregistrer le microphone. Après le clic, le navigateur traite l’audio en mono à 16 kHz, puis le worklet produit du PCM 16 bits little-endian par paquets de 20 ms hors du fil de l’interface. `src/pcmBuffer.ts` garde les premiers paquets dans l’ordre pendant la connexion et les transmet ensuite au PushAudioInputStream d’Azure. Le tampon avant connexion est limité à 20 secondes (640 Ko), sans fichier ni stockage persistant.

« Arrêter » coupe la capture et envoie aussi le dernier paquet incomplet. La fin du flux demande à Azure de finaliser les mots déjà capturés, y compris si l’arrêt a eu lieu avant sa connexion. Les résultats finaux sont attendus pendant 7 secondes, plus la durée d’audio conservée avant connexion. En cas d’échec, les segments confirmés restent affichés. Les pistes et temporisateurs sont libérés ; le traitement audio préparé est réutilisé pour accélérer la prise suivante, puis fermé au démontage du composant. Les hypothèses provisoires ne sont jamais présentées comme des résultats finaux.

La langue est identifiée pour chaque nouvelle prise parmi les deux variétés du profil technique (fr-CA et en-CA par défaut). Cette version n’est pas conçue pour reconnaître chaque changement de langue au milieu d’une phrase. Le sélecteur permet de forcer une langue pour comparer les résultats et ajuste alors l’interface.

Le dossier `public` doit être remis avec `src` : il contient `pcm-capture-worklet.js`, également copié dans `dist` par Vite. Après mise à jour du serveur de jetons, le redémarrer pour publier aussi sa date d’expiration. Le client utilise cette date pour ne pas prolonger artificiellement un jeton déjà en cache côté serveur.

Les propositions détaillées d’Azure peuvent remplacer un segment tout en préservant le reste de la prise. Le pourcentage affiché est la confiance du moteur pour un énoncé unique, pas le pourcentage de mots corrects. Pour plusieurs segments réunis, aucun pourcentage global artificiel n’est calculé. Le seuil d’avertissement de 75 % est un choix d’interface à évaluer, pas une garantie de précision.

## Microphone et bruit

L’application demande au navigateur la réduction du bruit, l’annulation d’écho, le contrôle automatique du gain et un canal mono. Leur application effective dépend du navigateur et du matériel. Le microphone par défaut et le traitement automatique sont utilisés. Le profil technique se trouve dans `src/speechProfile.ts` ; ces paramètres ne sont pas exposés dans l’interface visiteur. La lecture vocale du navigateur est arrêtée avant l’écoute pour limiter les retours de sa propre voix.

Le niveau numérique du microphone peut aider à repérer un signal très faible ou des pics proches du maximum. Ce n’est ni une mesure du niveau ambiant en dB SPL, ni une mesure du rapport voix/bruit. Une barre qui bouge peut refléter du bruit plutôt que la voix. L’indicateur ne sauvegarde aucun enregistrement audio.

Aucun résultat de test textuel ne démontre la précision acoustique dans le CRX. Pour la mesurer : utiliser le vrai microphone de la boîte, des voix représentatives et une liste fixe de questions, puis répéter les essais en environnement calme et dans le bruit réel. Comparer les erreurs de mots Azure avant correction, les erreurs après correction, les bâtiments identifiés, les confirmations nécessaires, les délais et les erreurs de détection de langue. Comparer aussi les variétés de français et les poids de vocabulaire. Si les résultats restent insuffisants, ces données de référence pourront servir à évaluer un autre modèle ou une adaptation dans Azure Speech Studio.

## Interface pour le responsable de l’intégration

La page `index.html`, montée par `src/main.tsx`, récupère maintenant la réponse du serveur IA existant de l’équipe. Après « Envoyer », elle affiche « Réponse en cours… », puis le texte et les commandes de lecture. `src/assistantApi.ts` envoie `{text, language}` vers `/api/ask` et transforme le champ `answer` renvoyé par `IA-Traitement/api.py` en `{text, language, id}` pour `ResponseVoice`. Une erreur audio ne retire pas le texte affiché. Une erreur du service de réponses affiche un message et un bouton « Réessayer » qui conserve la question en mémoire. Une réponse tardive à une ancienne demande est ignorée.

Vite transmet `/api/ask` vers `http://127.0.0.1:8000/ask`. Le serveur IA doit être démarré sur le même PC, avec sa base documentaire et sa configuration existantes. Si son port est différent, renseigner son adresse de base dans le `.env` **local** de Communication, puis redémarrer Vite :

```dotenv
INNOVA_AI_ORIGIN=http://127.0.0.1:8000
```

Cette adresse ne contient aucune clé. Les clés du moteur IA restent dans sa configuration serveur. Le proxy évite de modifier les règles CORS du sous-système IA. Le chemin, le corps de la requête et le format de réponse correspondent à l’API présente dans la branche `prototype-complet` ; aucun fichier d’un autre sous-système n’a été modifié.

Le pont iframe existant des questions, des accès rapides et de la langue est conservé. La réponse est affichée dans la carte Communication de l’iframe. L’historique de l’interface principale et les animations de l’avatar restent gérés par leurs sous-systèmes.

### Affichage compact de la réponse

La zone du texte de réponse est limitée à 144 pixels de hauteur, soit environ six lignes. Une réponse plus longue défile à l’intérieur de cette zone, à la souris, au toucher ou au clavier après l’avoir sélectionnée avec Tab. Chaque nouvelle réponse revient au début du texte. Les commandes vocales restent sous la zone et la voix continue de lire le texte complet. Les réponses courtes gardent leur hauteur naturelle. Ce réglage reste dans Communication et n’exige aucun changement de la page hôte.

Dans le prototype complet, `src/embeddedLayout.ts` communique aussi la hauteur réelle de la carte à l’hôte. Le raccordement de Communication dans `interface-utilisateur/all.js` applique cette hauteur après avoir vérifié l’origine et la fenêtre de l’expéditeur. L’iframe de `interface-utilisateur/index.html` commence à 320 pixels, puis s’adapte au contenu, au clavier, aux réponses et aux changements de langue. Cela remplace la réservation fixe de 680 pixels et retire le vide sous la carte. Le mode intégré retire également la hauteur minimale et les marges propres à la page autonome. Les autres fonctions de la page hôte restent inchangées.

Le composant réutilisable se trouve dans `src/CommunicationPanel.tsx`. Dans l’application React de l’équipe, l’importer puis fournir la fonction qui transmet la question au chatbot :

```tsx
import {CommunicationPanel} from './Communication/src/CommunicationPanel';
import type {CommunicationMessage} from './Communication/src/CommunicationPanel';

// Dans votre composant parent ; adapter le chemin d’import à votre dépôt.
// envoyerAuChatbot est la fonction déjà présente dans l’application intégrée.
<CommunicationPanel onMessage={(message:CommunicationMessage) => {
  envoyerAuChatbot(message);
}} />
```

Le composant importe ses propres styles, tous limités à `.innova-communication`. Ne pas importer `main.tsx` ou `page.css` dans le composant parent : ils montent la page autonome et son client HTTP. Pour importer uniquement `CommunicationPanel`, fournir `onMessage` et `response` depuis le parent comme ci-dessous ; cela évite de lancer un deuxième client IA. Les propriétés facultatives `responsePending`, `responseError` et `onRetryResponse` affichent l’attente, l’erreur et la relance. Conserver le serveur de jetons et le proxy `/api/speech-token` pour la voix.

Sans fonction `onMessage`, `send()` émet dans la même page l’événement existant :

```ts
window.addEventListener('innova:message', (event) => {
  const message = (event as CustomEvent).detail;
  // { text, language: 'fr' | 'en', inputMethod: 'voice' | 'keyboard', timestamp }
  // Transmettre à l’API de votre chatbot ici.
});
```

Le message garde le format `{text, language, inputMethod, timestamp}`. Le composant utilise la fonction fournie ou l’événement, pour éviter un double envoi. Pour une application distincte, relier l’événement à son API HTTP. Un choix manuel de bâtiment est classé comme une correction au clavier. L’équipe gère les sources officielles, la production des réponses, l’avatar, l’historique et l’export de la conversation complète. Le module ne sauvegarde plus un second historique local.

## Lire la réponse à voix haute

La lecture utilise Azure Speech avec un profil de mascotte masculin plus grave et cartoon par défaut. Les voix sont `fr-CA-ThierryNeural` et `en-CA-LiamNeural`, avec une hauteur diminuée de 14 % et un débit augmenté de 5 %. Les voix et les profils se trouvent dans `src/replyVoiceCharacter.ts` ; [la documentation Azure répertorie les voix](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=text-to-speech) et [les réglages de prosodie](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-synthesis-markup-voice).

La page `/test-voix.html` permet de choisir entre le profil masculin plus grave et cartoon et un profil féminin énergique et accueillant. Le choix est conservé sur le navigateur de cet appareil et s’applique à la lecture du prototype sur la même adresse. Un nouvel appareil commence avec le profil masculin plus grave et cartoon. Une ancienne préférence qui ne correspond plus à un profil disponible utilise le profil par défaut. Le changement interrompt la lecture en cours et invalide son ancien son en cache. Le sélecteur reste dans la page d’essai afin de conserver la carte de communication compacte.

La synthèse passe par le même serveur de jetons que la reconnaissance. Aucune nouvelle clé n’est requise dans le navigateur. Elle utilise le quota de la ressource Azure et transmet le texte de la réponse au service. Le texte est échappé avant la construction du SSML : son contenu ne peut pas injecter un changement de voix ou une balise.

Pour essayer la voix indépendamment du chatbot, ouvrir `/test-voix.html` à la même adresse locale que le prototype, choisir le profil et la langue puis cliquer sur « Afficher et lire ». Un court message d’accueil est fourni pour comparer les profils. Il peut être remplacé par un texte au choix. Cette page sert à essayer la voix ; elle ne produit aucune réponse universitaire. Le serveur vocal doit rester démarré.

Dans l’application React de l’équipe, passer la dernière réponse au composant :

```tsx
<CommunicationPanel
  onMessage={envoyerAuChatbot}
  response={{id:identifiantDeLaReponse, text:texteDeLaReponse, language:'fr'}}
/>
```

Utiliser la langue de la réponse (`fr` ou `en`) et un identifiant distinct pour chaque nouveau tour de conversation. Le texte reste affiché pendant la lecture, avec les commandes « Lire », « Arrêter » et « Lecture automatique ». Sans réponse reçue, aucun panneau supplémentaire n’apparaît.

Si l’interface affiche déjà la réponse, importer séparément `ResponseVoice` et utiliser `showText={false}` pour conserver uniquement les commandes vocales :

```tsx
import {ResponseVoice} from './Communication/src/ResponseVoice';

<div className="innova-communication">
  <ResponseVoice response={derniereReponse} showText={false} listening={microActif}/>
</div>
```

Pour un raccordement par événement dans la même page, après avoir affiché la réponse de l’IA :

```ts
window.dispatchEvent(new CustomEvent('innova:reply', {
  detail: {text:texteDeLaReponse, language:'fr', id:identifiantDeLaReponse}
}));
```

Pour un autre hôte React, choisir un raccordement : propriété React ou événement. `ResponseVoice` reçoit le texte à lire, sa langue et, éventuellement, un identifiant. La page fournie réalise déjà la conversion de l’API dans `assistantApi.ts`. L’événement doit être émis dans la page qui héberge le composant ; il ne traverse pas automatiquement une iframe ou un autre onglet.

« Parler » et l’envoi d’une nouvelle question interrompent la lecture et la synthèse en cours. Un résultat tardif est ignoré. Une réponse reçue pendant l’écoute reste écrite, sans démarrer une voix qui serait captée par le microphone. Pour un bouton micro externe, émettre `innova:voice-stop` avant de l’ouvrir et transmettre `listening={microActif}` au composant vocal.

La lecture automatique peut être désactivée et le bouton « Lire » reste disponible. Si le navigateur bloque la lecture automatique, cliquer sur « Lire » relance le son déjà préparé. La dernière piste est conservée uniquement en mémoire pour la relecture, puis libérée à la prochaine réponse ou à la fermeture. Les URL et le balisage Markdown sont retirés de la copie lue ; les codes comme CRX sont épelés. Le texte affiché n’est pas réécrit. Les réponses dépassant 10 000 caractères restent affichées mais ne sont pas lues en un seul bloc.

Dans le prototype complet, l’iframe de Communication porte `allow="microphone; autoplay"` pour déléguer aussi la lecture automatique au module. Cela garde les règles du navigateur : aucun réglage de sécurité de Chrome ou de Windows n’est désactivé. Voir la [documentation Chrome sur la lecture automatique dans une iframe](https://developer.chrome.com/blog/autoplay#iframe-delegation).

Les essais logiciels couvrent les langues FR/EN, l’arrêt pendant la préparation, l’arrivée de réponses dans le désordre, la relecture, les erreurs Azure et le refus de lecture automatique. Les essais du navigateur ont confirmé les états de lecture en français et en anglais, l’arrêt et le maintien du texte à l’écran. La page de test permet de démontrer cette fonction avec un texte saisi, indépendamment des autres prototypes.

## Réseau et données

`speech-token.mjs` utilise HTTPS avec TLS 1.2 et la validation normale des certificats, car le test sur ce PC réussissait avec TLS 1.2 et échouait avec la négociation par défaut. Le jeton Azure est réutilisé pendant 8 minutes, puis renouvelé ; une seule relance est effectuée pour les erreurs réseau ou temporaires. Une clé refusée n’est pas réessayée inutilement. Les journaux ne contiennent pas la clé ni le jeton.

La question en cours et le dernier résultat de transcription restent en mémoire du composant et sont effacés au rechargement. Après envoi, le composant vide le champ ; la conservation des échanges appartient à l’application intégrée. L’audio est transmis à Azure pendant l’écoute ; le retrait du texte technique dans la carte ne change pas ce fonctionnement. Prévoir l’information du visiteur dans l’accueil du prototype intégré selon les règles du projet.

Le serveur et le proxy Vite sont destinés au développement local. Pour un déploiement public, prévoir accès contrôlés, HTTPS et quotas. `vite preview` seul ne lance pas le serveur vocal.

## Vérification

Le champ de question affiche les hypothèses intermédiaires au fil de l’écoute. Les noms exacts et les confusions connues y sont harmonisés. Lorsqu’un segment Azure est finalisé, les petites différences de noms suffisamment nettes sont également corrigées, par exemple Moriset vers Morisset, Desmarai vers Desmarais et Montpeti vers Montpetit. Les alternatives Azure peuvent corroborer une correspondance. Aucun score de ressemblance n’est présenté comme un taux de précision.

Les corrections floues ne sont pas appliquées au dernier mot encore incomplet d’une hypothèse provisoire. Les segments finalisés restent séparés : une annulation ou un échec retire l’hypothèse provisoire plutôt que de la transmettre comme un résultat confirmé. Les noms saisis au clavier ne sont pas modifiés automatiquement. Le texte brut et la restauration restent disponibles après les corrections.

```powershell
npm test
npm run build
npm run check:server
```

`tests/assistantApi.test.ts` vérifie le contrat `{status:'success', answer, sources}` de l’API Python, la transmission FR/EN, les erreurs HTTP et réseau, les réponses vides, le délai maximal, la relance et l’annulation des résultats obsolètes. Ces tests utilisent une réponse simulée et n’appellent pas un modèle payant.

Les tests de capture vérifient aussi le tampon avant connexion, l’arrêt avant connexion, l’annulation, les autorisations tardives, le refus du microphone, la conservation du dernier fragment et le PCM produit par le worklet. Un essai navigateur avec un signal synthétique a mesuré 226 ms jusqu’au premier paquet lors du premier clic, puis 37 ms avec le traitement déjà préparé. Les essais avec une source synthétique à 48 kHz ont aussi confirmé le rééchantillonnage ; leur délai total a varié de 201 à 982 ms selon le démarrage de la source. Dans la mesure instrumentée de 201 ms, la source a mis 188 ms à fournir le flux et le traitement de capture 13 ms supplémentaires. Ces chiffres ne mesurent pas le délai d’un microphone physique et ne garantissent pas un départ instantané sur tout appareil. Quatre essais réels du service Azure ont traité deux phrases synthétisées FR/EN, avec et sans bruit artificiel, en terminant l’audio avant la connexion. Les phrases ont été reçues intégralement ; cela ne constitue pas un taux de reconnaissance dans le bruit réel du CRX.

Les tests du catalogue couvrent 100 noms français/anglais, 204 formes épelées et 100 variantes textuelles avec une faute, sur les 50 bâtiments. S’y ajoutent 250 formulations courantes, dont « Où je peux trouver… », et des cas de transcription ciblés sur Morisset, ainsi que les faux positifs, les pauses, la finalisation, la conservation des segments et les jetons. Les sorties signalées « bibliothèque Maurice », « bâtiment mauricé », « bibliothèque mauricien » et leurs équivalents anglais sont corrigées vers Morisset, dès l’hypothèse provisoire. Les questions « Où puis-je trouver… », « Où est-ce que je peux trouver… » et les bâtiments introduits explicitement sont également pris en charge. La règle exige qu’un nom de bâtiment soit introduit par un terme comme bibliothèque, bâtiment, pavillon, Library, building ou Hall. Le prénom Maurice et l’adjectif mauricien restent inchangés dans les autres phrases, y compris lorsqu’une personne se trouve dans un bâtiment. Le texte brut et le score Azure restent conservés. Ces chiffres décrivent des tests logiciels déterministes et ne constituent pas un taux de reconnaissance au microphone.

Documentation Azure : https://learn.microsoft.com/azure/ai-services/speech-service/improve-accuracy-phrase-list
