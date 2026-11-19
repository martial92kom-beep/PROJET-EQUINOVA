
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

            alert("Votre temps est écoulé. Votre session est terminée.");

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


// Démarrer le timer à la première interaction avec l'interface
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


// Annuler la fin de session
document.getElementById("cancelExit").addEventListener(
    "click",
    function() {

        document.getElementById("confirmPopup").style.display = "none";

    }
);


// Confirmer la fin de session
document.getElementById("confirmExit").addEventListener(
    "click",
    function() {

        resetToStart();

        alert("Votre session est terminée. Merci d'avoir utilisé INNOVA !");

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

        alert("La bibliothèque QR Code n'est pas disponible. Vérifiez votre connexion Internet.");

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

                alert("Impossible de générer le code QR.");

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

    if (holdInterval || !startScreen.classList.contains("sos-hidden")) {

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


// Empêcher le menu contextuel sur le bouton SOS
sosButton.addEventListener("contextmenu", function(event) {
    event.preventDefault();
});


// =====================================
// CHOIX DU SERVICE
// =====================================

function confirmService(service) {

    selectedService = service;

    document.getElementById("confirmText").innerText =
        "Voulez-vous vraiment afficher les informations pour : " +
        service + " ?";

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
        return;
    }

    menuScreen.classList.add("sos-hidden");

    infoScreen.classList.remove("sos-hidden");

    document.getElementById("serviceName").innerText =
        selectedService;

    document.getElementById("servicePhone").innerText =
        "Téléphone : " + info.Telephone;

    document.getElementById("serviceLocation").innerText =
        "Emplacement : " + info.Emplacement;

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
