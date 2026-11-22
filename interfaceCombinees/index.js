// =====================================
// LANGUES FRANÇAIS / ANGLAIS
// =====================================

let langueActuelle = "fr";

const traductions = {

    fr: {
        question: "Posez-moi une question",
        avatar: "Choisir l'avatar",
        quickAccess: "Accès rapide",
        login: "Se connecter",
        sos: "SOS",
        qr: "QR CODE",
        end: "Fin session",

        qrTitle: "Transfert de conversation",
        qrDescription: "Scannez ce code QR avec votre téléphone.",
        generateQR: "Générer le code QR",

        endTitle: "Terminer la session ?",
        endDescription: "Voulez-vous vraiment quitter la session ?",
        cancel: "Annuler",
        confirm: "Confirmer",

        sosTitle: "Assistance SOS",
        sosInstruction: "Maintenez le bouton pendant 3 secondes",
        back: "Retour",
        emergencyTitle: "Services d'urgence",
        emergencyDescription: "Sélectionnez le service dont vous avez besoin.",

        police: "Police",
        ambulance: "Ambulance",
        campusSecurity: "Sécurité du campus",
        generalHelp: "Aide générale",

        call: "Appeler",
        backSOS: "Retour à SOS",
        sosConfirmation: "Confirmation",

        confirmService: "Voulez-vous vraiment afficher les informations pour : ",
        phone: "Téléphone : ",
        location: "Emplacement : ",

        timeExpired: "Votre temps est écoulé. Votre session est terminée.",
        sessionEnded: "Votre session est terminée. Merci d'avoir utilisé INNOVA !",
        qrUnavailable: "La bibliothèque QR Code n'est pas disponible. Vérifiez votre connexion Internet.",
        qrError: "Impossible de générer le code QR.",
        serviceNotAvailable: "Informations du service indisponibles."
    },

    en: {
        question: "Ask me a question",
        avatar: "Choose avatar",
        quickAccess: "Quick access",
        login: "Log in",
        sos: "SOS",
        qr: "QR CODE",
        end: "End session",

        qrTitle: "Conversation transfer",
        qrDescription: "Scan this QR code with your phone.",
        generateQR: "Generate QR code",

        endTitle: "End session?",
        endDescription: "Are you sure you want to leave the session?",
        cancel: "Cancel",
        confirm: "Confirm",

        sosTitle: "SOS Assistance",
        sosInstruction: "Hold the button for 3 seconds",
        back: "Back",
        emergencyTitle: "Emergency services",
        emergencyDescription: "Select the service you need.",

        police: "Police",
        ambulance: "Ambulance",
        campusSecurity: "Campus Security",
        generalHelp: "General Help",

        call: "Call",
        backSOS: "Back to SOS",
        sosConfirmation: "Confirmation",

        confirmService: "Do you really want to display the information for: ",
        phone: "Phone: ",
        location: "Location: ",

        timeExpired: "Your time has expired. Your session has ended.",
        sessionEnded: "Your session has ended. Thank you for using INNOVA!",
        qrUnavailable: "The QR Code library is unavailable. Please check your Internet connection.",
        qrError: "Unable to generate the QR code.",
        serviceNotAvailable: "Service information is unavailable."
    }

};


// Fonction pour obtenir une traduction
function t(cle) {
    return traductions[langueActuelle][cle];
}


// Changer la langue de l'interface
function changerLangue() {

    langueActuelle = langueActuelle === "fr" ? "en" : "fr";

    document.documentElement.lang = langueActuelle;

    document.getElementById("bouton-langue").setAttribute(
        "aria-label",
        langueActuelle === "fr" ? "Switch to English" : "Passer en français"
    );

    appliquerLangue();

}


// Appliquer les traductions
function appliquerLangue() {

    const elements = {

        questionText: "question",
        avatarButtonText: "avatar",
        quickAccessText: "quickAccess",
        loginText: "login",
        sosButtonText: "sos",
        qrButtonText: "qr",
        endButtonText: "end",

        qrTitle: "qrTitle",
        qrDescription: "qrDescription",
        generateQRText: "generateQR",

        endTitle: "endTitle",
        endDescription: "endDescription",
        cancelExit: "cancel",
        confirmExit: "confirm",

        sosTitle: "sosTitle",
        sosInstruction: "sosInstruction",
        sosBackStart: "back",

        emergencyTitle: "emergencyTitle",
        emergencyDescription: "emergencyDescription",
        policeText: "police",
        ambulanceText: "ambulance",
        campusSecurityText: "campusSecurity",
        generalHelpText: "generalHelp",
        sosBackMenu: "back",

        callServiceText: "call",
        sosBackInfo: "backSOS",

        sosConfirmTitle: "sosConfirmation",
        cancelButton: "cancel",
        confirmButton: "confirm"

    };

    for (const id in elements) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = t(elements[id]);
        }

    }

}


// =====================================
// NAVIGATION
// =====================================

function ouvrirConnexion() {
    window.location.href = "connexion.html";
}

function ouvrirLiens() {
    window.location.href = "LiensAccessRapide.html";
}


// =====================================
// TIMER DE SESSION
// =====================================

const timerDisplay = document.getElementById("timer");
const progressBar = document.getElementById("progressBar");

let timer;
let remainingTime = 180;
let sessionActive = false;

const totalTime = 180;


// Démarrer le timer
function startSession() {

    if (sessionActive) {
        return;
    }

    sessionActive = true;
    remainingTime = totalTime;

    updateDisplay();

    clearInterval(timer);

    timer = setInterval(function() {

        remainingTime--;

        updateDisplay();

        if (remainingTime <= 0) {

            clearInterval(timer);

            sessionActive = false;

            remainingTime = totalTime;

            updateDisplay();

            alert(t("timeExpired"));

        }

    }, 1000);
}


// Mettre à jour le timer
function updateDisplay() {

    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;

    timerDisplay.textContent =
        minutes + ":" + String(seconds).padStart(2, "0");

    const percent = (remainingTime / totalTime) * 100;

    progressBar.style.width = percent + "%";

    if (percent > 50) {
        progressBar.style.backgroundColor = "#2E9D59";
    }
    else if (percent > 25) {
        progressBar.style.backgroundColor = "#E5A000";
    }
    else {
        progressBar.style.backgroundColor = "#B91C1C";
    }

}


// Démarrer le timer à la première interaction
document.querySelector(".main-content").addEventListener(
    "click",
    startSession
);


// Réinitialiser le timer
function resetToStart() {

    clearInterval(timer);

    sessionActive = false;

    remainingTime = totalTime;

    updateDisplay();

    fermerQR();
    fermerSOS();

    document.getElementById("confirmPopup").style.display = "none";

}


// =====================================
// FIN DE SESSION
// =====================================

function terminerSession() {

    document.getElementById("confirmPopup").style.display = "flex";

}


document.getElementById("cancelExit").addEventListener(
    "click",
    function() {

        document.getElementById("confirmPopup").style.display = "none";

    }
);


document.getElementById("confirmExit").addEventListener(
    "click",
    function() {

        resetToStart();

        alert(t("sessionEnded"));

    }
);


// =====================================
// QR CODE
// =====================================

function ouvrirQR() {

    document.getElementById("qrModal").style.display = "flex";

    generateQR();

}


function fermerQR() {

    document.getElementById("qrModal").style.display = "none";

}


function generateQR() {

    const conversation =

`CONVERSATION TRANSFÉRÉE

Utilisateur :
Bonjour.

Chatbot :
Comment puis-je vous aider ?

Utilisateur :
Où se trouve la bibliothèque ?

Chatbot :
La bibliothèque Morisset est située
au centre du campus.

Fin de la conversation.`;

    const encodedConversation =
        encodeURIComponent(conversation);

    const url =
        "https://thomasvm27.github.io/chatbot-conversation/?conversation="
        + encodedConversation;

    if (typeof QRCode === "undefined") {

        alert(t("qrUnavailable"));

        return;

    }

    QRCode.toCanvas(
        document.getElementById("qrCanvas"),
        url,
        {
            width: 300
        },
        function(error) {

            if (error) {

                console.error(error);

                alert(t("qrError"));

            }

        }
    );

}


// =====================================
// SYSTÈME SOS
// =====================================

const sosButton = document.getElementById("sosButton");

const startScreen = document.getElementById("startScreen");
const menuScreen = document.getElementById("menuScreen");
const infoScreen = document.getElementById("infoScreen");

const sosModal = document.getElementById("sosModal");

const sosConfirmPopup =
    document.getElementById("sosConfirmPopup");

const cancelButton =
    document.getElementById("cancelButton");

const confirmButton =
    document.getElementById("confirmButton");

const progressRing =
    document.getElementById("progressRing");

const radius = 110;

const circumference = 2 * Math.PI * radius;

progressRing.style.strokeDasharray = circumference;
progressRing.style.strokeDashoffset = circumference;

let holdStart;
let holdInterval;

let selectedService = "";

let holdTriggered = false;


// Informations des services
const services = {

    "Police": {
        Telephone: "911",
        Emplacement: "Services d'urgence du Service de police d'Ottawa"
    },

    "Ambulance": {
        Telephone: "911",
        Emplacement: "Services médicaux d'urgence d'Ottawa"
    },

    "Sécurité du campus": {
        Telephone: "613-562-5411",
        Emplacement: "Services de protection, 141 Louis-Pasteur, Université d'Ottawa"
    },

    "Aide générale": {
        Telephone: "613-562-5700",
        Emplacement: "InfoService, Pavillon Tabaret, 550 rue Cumberland"
    }

};


// Traduction des noms de services
function traduireNomService(service) {

    const cles = {
        "Police": "police",
        "Ambulance": "ambulance",
        "Sécurité du campus": "campusSecurity",
        "Aide générale": "generalHelp"
    };

    return t(cles[service]);

}


// Traduction des emplacements
function traduireEmplacement(service) {

    if (langueActuelle === "fr") {
        return services[service].Emplacement;
    }

    const emplacementsAnglais = {

        "Police": "Emergency services from the Ottawa Police Service",

        "Ambulance": "Emergency medical services in Ottawa",

        "Sécurité du campus": "Protection Services, 141 Louis-Pasteur, University of Ottawa",

        "Aide générale": "InfoService, Tabaret Hall, 550 Cumberland Street"

    };

    return emplacementsAnglais[service];

}


// Mettre à jour le cercle de progression
function updateRing(percent) {

    const offset =
        circumference - (percent / 100) * circumference;

    progressRing.style.strokeDashoffset = offset;

}


// Ouvrir la fenêtre SOS
function ouvrirSOS() {

    sosModal.style.display = "flex";

    resetSystem();

}


// Démarrer le maintien du bouton
function startHold(event) {

    event.preventDefault();

    if (holdInterval || startScreen.classList.contains("sos-hidden")) {
        return;
    }

    holdTriggered = false;

    holdStart = Date.now();

    holdInterval = setInterval(function() {

        const elapsed = Date.now() - holdStart;

        const percent = Math.min((elapsed / 3000) * 100, 100);

        updateRing(percent);

        if (elapsed >= 3000) {

            clearInterval(holdInterval);

            holdInterval = null;

            holdTriggered = true;

            startScreen.classList.add("sos-hidden");

            menuScreen.classList.remove("sos-hidden");

        }

    }, 20);

}


// Arrêter le maintien
function cancelHold() {

    if (holdInterval) {

        clearInterval(holdInterval);

        holdInterval = null;

    }

    if (!holdTriggered) {

        updateRing(0);

    }

}


// Événements souris et écran tactile
sosButton.addEventListener("pointerdown", startHold);
sosButton.addEventListener("pointerup", cancelHold);
sosButton.addEventListener("pointerleave", cancelHold);
sosButton.addEventListener("pointercancel", cancelHold);


// Empêcher le menu contextuel
sosButton.addEventListener("contextmenu", function(event) {
    event.preventDefault();
});


// =====================================
// CHOIX DU SERVICE
// =====================================

function confirmService(service) {

    selectedService = service;

    document.getElementById("confirmText").innerText =
        t("confirmService") + traduireNomService(service) + " ?";

    sosConfirmPopup.style.display = "flex";

}


// Annuler le choix du service
cancelButton.addEventListener("click", function() {

    sosConfirmPopup.style.display = "none";

});


// Confirmer le choix du service
confirmButton.addEventListener("click", function() {

    sosConfirmPopup.style.display = "none";

    const info = services[selectedService];

    if (!info) {

        alert(t("serviceNotAvailable"));

        return;

    }

    menuScreen.classList.add("sos-hidden");

    infoScreen.classList.remove("sos-hidden");

    document.getElementById("serviceName").innerText =
        traduireNomService(selectedService);

    document.getElementById("servicePhone").innerText =
        t("phone") + info.Telephone;

    document.getElementById("serviceLocation").innerText =
        t("location") + traduireEmplacement(selectedService);

    // Préparer le bouton d'appel
    const callButton =
        document.getElementById("callServiceButton");

    callButton.onclick = function() {

        window.location.href = "tel:" + info.Telephone;

    };

});


// =====================================
// RÉINITIALISER LE SYSTÈME SOS
// =====================================

function resetSystem() {

    cancelHold();

    holdTriggered = false;

    selectedService = "";

    infoScreen.classList.add("sos-hidden");

    menuScreen.classList.add("sos-hidden");

    startScreen.classList.remove("sos-hidden");

    sosConfirmPopup.style.display = "none";

    updateRing(0);

}


// Fermer la fenêtre SOS
function fermerSOS() {

    cancelHold();

    resetSystem();

    sosModal.style.display = "none";

}


// Appliquer le français au chargement
appliquerLangue();


