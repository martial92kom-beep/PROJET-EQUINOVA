
// EKINOVA - TRADUCTION GLOBALE FR/EN

(() => {
'use strict';

if (window.EkinovaLangue) return;

// ==========================================
// 1. DICTIONNAIRE DE TRADUCTION
// ==========================================

const traductions = {

    // INTERFACE PRINCIPALE - MARTIAL

    "Bienvenue à l'Université d'Ottawa": "Welcome to the University of Ottawa",
    "Bonjour ! Comment puis-je vous aider ?": "Hello! How can I help you?",
    "Posez votre question ici.": "Ask your question here.",
    "Posez-moi une question": "Ask me a question",
    "Posez moi une question": "Ask me a question",
    "Choisir l'avatar": "Choose an avatar",
    "Choisir votre avatar": "Select your avatar",
    "Changer votre avatar": "Change your avatar",
    "Changez votre avatar": "Change your avatar",
    "Changer d'avatar": "Switch avatars",
    "Bienvenue": "Welcome",
    "Accueil": "Home",
    "Se connecter": "Sign in",
    "Connexion": "Login",
    "Déconnexion": "Logout",
    "Fin session": "End session",
    "QR CODE": "QR CODE",
    "uOttawa": "uOttawa",
    "EkINOVA - Interface bilingue": "EkINOVA - Bilingual interface",

    // MARIEM - ACCÈS RAPIDES

    "Liens Rapides - uOttawa": "Quick Links - uOttawa",
    "Accès rapide": "Quick access",
    "Accès rapides": "Quick links",
    "Liens Rapides": "Quick Links",
    "Liens rapides": "Quick links",
    "Accédez rapidement aux ressources dont vous avez besoin": "Quickly access the resources you need",
    "Direction": "Directions",
    "Finances": "Finances",
    "Alimentation": "Food",
    "Bourses": "Scholarships",
    "Imprimante": "Printer",
    "Retour à l'accueil": "Back to home",

    // ==========================================
    // AJOUT - QUESTIONS PREDEFINIES ACCES RAPIDE
    // ==========================================

    "Sélectionnez la question que vous souhaitez poser.": "Select the question you would like to ask.",
    "Retour aux catégories": "Back to categories",

    // DIRECTION

    "Où se trouve le bureau des admissions ?": "Where is the admissions office?",
    "Où se trouve la bibliothèque Morisset ?": "Where is the Morisset Library?",
    "Comment trouver la Faculté de génie ?": "How do I find the Faculty of Engineering?",
    "Où se trouve InfoService ?": "Where is InfoService?",
    "Où se trouvent les toilettes les plus proches ?": "Where are the nearest washrooms?",

    // FINANCES

    "Comment payer mes droits de scolarité ?": "How do I pay my tuition fees?",
    "Où consulter mon relevé de compte ?": "Where can I view my statement of account?",
    "Quelles sont les dates limites de paiement ?": "What are the payment deadlines?",
    "Comment obtenir un remboursement ?": "How do I get a refund?",
    "Comment contacter le service des finances ?": "How do I contact Financial Services?",

    // ALIMENTATION

    "Où se trouve la salle à manger ?": "Where is the Dining Hall?",
    "Quels sont les restaurants sur le campus ?": "What restaurants are available on campus?",
    "Quels sont les horaires de la salle à manger ?": "What are the Dining Hall opening hours?",
    "Comment acheter un forfait alimentaire ?": "How do I purchase a meal plan?",
    "Où puis-je réchauffer mon repas ?": "Where can I heat up my meal?",

    // BOURSES

    "Quelles bourses sont disponibles ?": "What scholarships are available?",
    "Comment faire une demande de bourse ?": "How do I apply for a scholarship?",
    "Quelles sont les conditions d'admissibilité ?": "What are the eligibility requirements?",
    "Quelles sont les dates limites de candidature ?": "What are the application deadlines?",
    "Comment consulter mes demandes de bourses ?": "How can I view my scholarship applications?",

    // IMPRIMANTE

    "Où puis-je imprimer un document ?": "Where can I print a document?",
    "Comment utiliser les imprimantes du campus ?": "How do I use the campus printers?",
    "Combien coûte une impression ?": "How much does printing cost?",
    "Comment recharger mon compte d'impression ?": "How do I add funds to my printing account?",
    "Comment numériser un document ?": "How do I scan a document?",

    // FIN DE L'AJOUT

    // THOMAS - CODE QR

    "Conversation transférée": "Transferred conversation",
    "Prototype Code QR": "QR Code Prototype",
    "Transfert de conversation": "Conversation transfer",
    "Générer le code QR": "Generate QR code",
    "Scannez le code QR avec votre téléphone.": "Scan the QR code with your phone.",
    "Scannez ce code QR avec votre téléphone.": "Scan this QR code with your phone.",
    "Scanner le code QR": "Scan the QR code",
    "La bibliothèque QR Code n'est pas disponible. Vérifiez votre connexion Internet.": "The QR code library is unavailable. Check your Internet connection.",
    "Impossible de générer le code QR.": "Unable to generate the QR code.",
    "Aucune conversation à transférer.": "No conversation to transfer.",
    "Utilisateur": "User",
    "Chatbot": "Chatbot",
    "Fin de la conversation.": "End of conversation.",
    "Exemple de conversation": "Sample conversation",

    // THOMAS - MINUTEUR ET SESSION

    "Minuteur de session": "Session timer",
    "Appuyez n'importe où pour commencer": "Tap anywhere to start",
    "Terminer la session": "End session",
    "Terminer la session ?": "End the session?",
    "Voulez-vous vraiment quitter la session ?": "Are you sure you want to leave the session?",
    "Voulez-vous vraiment terminer votre session ?": "Are you sure you want to end your session?",
    "Votre session est terminée. Merci d'avoir utilisé INNOVA !": "Your session has ended. Thank you for using INNOVA!",
    "Votre temps est écoulé. Votre session est terminée.": "Your time is up. Your session has ended.",
    "Session terminée": "Session ended",
    "Merci de votre visite": "Thank you for visiting",
    "Annuler": "Cancel",
    "Confirmer": "Confirm",

    // THOMAS - SOS

    "SOS Prototype": "SOS Prototype",
    "SOS": "SOS",
    "Assistance SOS": "SOS assistance",
    "Maintiens pendant 3 secondes": "Press and hold for 3 seconds",
    "Maintenez le bouton pendant 3 secondes": "Press and hold the button for 3 seconds",
    "Services d'urgence": "Emergency services",
    "Sélectionnez le service dont vous avez besoin.": "Select the service you need.",
    "Confirmation": "Confirmation",
    "Police": "Police",
    "Ambulance": "Ambulance",
    "Sécurité du campus": "Campus security",
    "Aide générale": "General assistance",
    "Retour à SOS": "Back to SOS",
    "Appeler": "Call",

    "Voulez-vous contacter : Police ?": "Would you like to contact the police?",
    "Voulez-vous contacter : Ambulance ?": "Would you like to contact ambulance services?",
    "Voulez-vous contacter : Sécurité du campus ?": "Would you like to contact campus security?",
    "Voulez-vous contacter : Aide générale ?": "Would you like to contact general assistance?",

    "Voulez-vous vraiment afficher les informations pour : Police ?": "Do you really want to display information about the police?",
    "Voulez-vous vraiment afficher les informations pour : Ambulance ?": "Do you really want to display information about ambulance services?",
    "Voulez-vous vraiment afficher les informations pour : Sécurité du campus ?": "Do you really want to display information about campus security?",
    "Voulez-vous vraiment afficher les informations pour : Aide générale ?": "Do you really want to display information about general assistance?",

    // THOMAS - COORDONNÉES

    "Téléphone": "Phone",
    "Téléphone :": "Phone:",
    "Emplacement": "Location",
    "Emplacement :": "Location:",

    "Les services d'urgence envoyés par le Service de police d'Ottawa": "Emergency services dispatched by the Ottawa Police Service",

    "Les services médicaux d'urgence envoyés par le Service paramédical d'Ottawa": "Emergency medical services dispatched by the Ottawa Paramedic Service",

    "Services d'urgence du Service de police d'Ottawa": "Ottawa Police Service emergency services",

    "Services médicaux d'urgence d'Ottawa": "Ottawa emergency medical services",

    "Services de protection": "Protection Services",
    "Pavillon Tabaret": "Tabaret Hall",
    "Université d'Ottawa": "University of Ottawa",
    "rue Cumberland": "Cumberland Street",

    // AUTRES TEXTES GÉNÉRAUX

    "Retour": "Back",
    "Fermer": "Close",
    "Ouvrir": "Open",
    "Aide": "Help",
    "Services étudiants": "Student services",
    "Bibliothèque": "Library",
    "Inscriptions": "Registration",
    "Admission": "Admission",
    "Horaire": "Schedule",
    "Horaires des cours": "Course schedules",
    "Plan du campus": "Campus map",
    "Facultés": "Faculties",
    "Programmes": "Programs",
    "Informations": "Information",
    "Nous contacter": "Contact us",
    "Envoyer": "Send",
    "Rechercher": "Search",
    "Parlez maintenant": "Speak now",
    "Veuillez patienter": "Please wait",
    "Écouter": "Listen",
    "Caméra": "Camera",
    "Microphone": "Microphone"

};

// ==========================================
// 2. MÉMORISATION DE LA LANGUE
// ==========================================

const cle = 'langue';

function lire() {

    try {

        return localStorage.getItem(cle) === 'en'
            ? 'en' : 'fr';

    } catch {

        return 'fr';

    }

}

let langue = lire();

// ==========================================
// 3. NORMALISATION DES TEXTES
// ==========================================

const normaliser = s => s
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\s+([:?!.,])/g, '$1')
    .trim()
    .toLowerCase();

const dico = new Map(

    Object.entries(traductions).map(
        ([f, e]) => [normaliser(f), e]
    )

);

// ==========================================
// 4. FONCTION DE TRADUCTION
// ==========================================

function anglais(s) {

    const t = s.trim();

    if (!t) return s;

    let r = dico.get(normaliser(t));

    if (r === undefined) {

        const m = t.match(
            /^(Téléphone|Emplacement)\s*:\s*(.*)$/is
        );

        if (m) {

            r = (

                normaliser(m[1]) === 'téléphone'
                    ? 'Phone: '
                    : 'Location: '

            ) + anglais(m[2]);

        } else if (

            /^(Services de protection|InfoService)[,\s]/i.test(t)

        ) {

            r = t

                .replace(
                    /Services de protection/gi,
                    'Protection Services'
                )

                .replace(
                    /Pavillon Tabaret/gi,
                    'Tabaret Hall'
                )

                .replace(
                    /Université d['’]Ottawa/gi,
                    'University of Ottawa'
                )

                .replace(
                    /550 rue Cumberland/gi,
                    '550 Cumberland Street'
                );

        }

    }

    return r === undefined
        ? s
        : s.replace(t, () => r);

}

// ==========================================
// 5. CONSERVATION DES TEXTES ORIGINAUX
// ==========================================

const textes = new WeakMap();

const attributs = new WeakMap();

const exclus =

    'script,style,code,pre,textarea,' +
    '[contenteditable],#bouton-langue,' +
    '[data-no-translate]';

const attrs = [

    'placeholder',
    'title',
    'aria-label',
    'alt'

];

function appliquer(original, actuel, ecrire) {

    if (actuel !== original.dernier) {

        original.fr = actuel;

    }

    const suivant =

        langue === 'en'
            ? anglais(original.fr)
            : original.fr;

    if (suivant !== actuel) {

        ecrire(suivant);

    }

    original.dernier = suivant;

}

// ==========================================
// 6. SURVEILLANCE DE LA PAGE
// ==========================================

let observateur;

function surveiller() {

    observateur?.observe(

        document.documentElement,

        {

            subtree: true,

            childList: true,

            characterData: true,

            attributes: true,

            attributeFilter: [

                ...attrs,

                'value'

            ]

        }

    );

}

// ==========================================
// 7. TRADUCTION GLOBALE DE LA PAGE
// ==========================================

function traduirePage() {

    if (!document.body) return;

    observateur?.disconnect();

    try {

        document.documentElement.lang = langue;

        const walker = document.createTreeWalker(

            document.body,

            NodeFilter.SHOW_TEXT

        );

        let n;

        while ((n = walker.nextNode())) {

            if (

                !n.parentElement ||

                n.parentElement.closest(exclus)

            ) {

                continue;

            }

            if (!textes.has(n)) {

                textes.set(n, {

                    fr: n.nodeValue,

                    dernier: n.nodeValue

                });

            }

            appliquer(

                textes.get(n),

                n.nodeValue,

                v => n.nodeValue = v

            );

        }

        const elements =

            document.querySelectorAll(

                '[placeholder],[title],[aria-label],[alt],' +

                'input[type=button],input[type=submit],' +

                'input[type=reset]'

            );

        for (const el of elements) {

            if (el.closest(exclus)) continue;

            if (!attributs.has(el)) {

                attributs.set(el, new Map());

            }

            const mem = attributs.get(el);

            const listeAttributs = [

                ...attrs,

                ...(

                    el.matches(

                        'input[type=button],' +

                        'input[type=submit],' +

                        'input[type=reset]'

                    )

                    ? ['value']

                    : []

                )

            ];

            for (const a of listeAttributs) {

                if (!el.hasAttribute(a)) continue;

                const v = el.getAttribute(a);

                if (!mem.has(a)) {

                    mem.set(a, {

                        fr: v,

                        dernier: v

                    });

                }

                appliquer(

                    mem.get(a),

                    v,

                    x => el.setAttribute(a, x)

                );

            }

        }

        // Traduction du titre de la page

        const titre =

            document.querySelector('title');

        if (titre) {

            if (!textes.has(titre)) {

                textes.set(titre, {

                    fr: titre.textContent,

                    dernier: titre.textContent

                });

            }

            appliquer(

                textes.get(titre),

                titre.textContent,

                v => titre.textContent = v

            );

        }

        // Mise à jour du bouton FR/EN

        const bouton =

            document.getElementById('bouton-langue');

        if (bouton) {

            bouton.setAttribute(

                'aria-label',

                langue === 'fr'

                    ? 'Switch to English'

                    : 'Passer en français'

            );

        }

    } finally {

        surveiller();

    }

}

// ==========================================
// 8. CHANGEMENT DE LANGUE
// ==========================================

function changerLangue() {

    langue = langue === 'fr' ? 'en' : 'fr';

    try {

        localStorage.setItem(cle, langue);

    } catch {}

    traduirePage();

    document.dispatchEvent(

        new CustomEvent('langueChangee', {

            detail: {

                langue

            }

        })

    );

}

// ==========================================
// 9. CONNEXION AUX AUTRES SOUS-SYSTÈMES
// ==========================================

window.traduireTexte = s =>

    langue === 'en'

        ? anglais(String(s))

        : String(s);

window.EkinovaLangue = {

    get langue() {

        return langue;

    },

    traduireTexte: window.traduireTexte,

    changerLangue,

    traduirePage

};

// ==========================================
// 10. INITIALISATION AUTOMATIQUE
// ==========================================

function init() {

    observateur =

        new MutationObserver(traduirePage);

    document.addEventListener('click', e => {

        if (

            e.target instanceof Element &&

            e.target.closest('#bouton-langue')

        ) {

            changerLangue();

        }

    });

    traduirePage();

}

// Synchronisation de la langue entre les pages
// et les onglets du même serveur

window.addEventListener('storage', e => {

    if (e.key === cle) {

        langue = lire();

        traduirePage();

        document.dispatchEvent(

            new CustomEvent('langueChangee', {

                detail: {

                    langue

                }

            })

        );

    }

});

if (document.readyState === 'loading') {

    document.addEventListener(

        'DOMContentLoaded',

        init,

        { once: true }

    );

} else {

    init();

}

})();
