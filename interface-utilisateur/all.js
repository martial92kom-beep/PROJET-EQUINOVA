// ============================================
// PROJET EQUINOVA
// Connexion des fonctions de l'interface
// ============================================


// Ouvrir la page des accès rapides
function ouvrirLiens() {

    window.location.href = "LiensAccessRapide.html";

}


// Ouvrir le sous-système SOS
function ouvrirSOS() {

    window.location.href =
        "../Sécurité et services/SOS button/index.html";

}


// Ouvrir le sous-système QR Code
function ouvrirQRCode() {

    window.location.href =
        "../Sécurité et services/QR code/index.html";

}


// Terminer la session
function terminerSession() {

    const langue = document.documentElement.lang;

    const messageConfirmation = langue === "en"
        ? "Are you sure you want to end your session?"
        : "Voulez-vous vraiment terminer votre session ?";

    const messageFin = langue === "en"
        ? "Your session has ended. Thank you for using INNOVA!"
        : "Votre session est terminée. Merci d'avoir utilisé INNOVA !";

    let confirmation = confirm(messageConfirmation);

    if (confirmation) {

        alert(messageFin);

        window.location.href = "index.html";

    }

}


// Connexion des boutons SOS et QR Code
document.addEventListener("DOMContentLoaded", function () {

    const boutonSOS = document.querySelector(".bottom-action.sos");

    const boutonQR = document.querySelector(".bottom-action.qr");

    if (boutonSOS) {

        boutonSOS.addEventListener("click", ouvrirSOS);

    }

    if (boutonQR) {

        boutonQR.addEventListener("click", ouvrirQRCode);

    }

});


// ============================================
// CONNEXION AU MODULE DE COMMUNICATION DE JAD
// ============================================

const communicationURL = "http://127.0.0.1:5173";

document.addEventListener("DOMContentLoaded", () => {

    const frame = document.getElementById("communication-frame");

    const bouton = document.getElementById("ouvrir-communication");

    if (!frame || !bouton) return;


    // Synchronisation de la langue FR/EN
    const synchroniser = () => {

        frame.contentWindow?.postMessage({

            type: "innova:language",

            langue: document.documentElement.lang

        }, communicationURL);

    };


    // Afficher ou masquer le module de communication
    bouton.addEventListener("click", () => {

        frame.hidden = !frame.hidden;

        bouton.setAttribute(
            "aria-expanded",
            String(!frame.hidden)
        );

        if (!frame.hidden && !frame.hasAttribute("src")) {

            frame.src = communicationURL + "/?embedded=1";

        } else if (!frame.hidden) {

            synchroniser();

        }

    });


    // Synchroniser la langue au chargement
    frame.addEventListener("load", synchroniser);


    // Synchroniser après un changement FR/EN
    document.addEventListener(
        "langueChangee",
        synchroniser
    );


    // Recevoir les messages du module de Jad
    window.addEventListener("message", event => {

        if (
            event.origin !== communicationURL ||
            event.source !== frame.contentWindow
        ) return;


        if (event.data?.type === "innova:ready") {

            synchroniser();

        }


        // Préparation de la connexion avec l'IA de Félix
        if (
            event.data?.type === "innova:message" &&
            typeof event.data.message?.text === "string"
        ) {

            window.dispatchEvent(

                new CustomEvent("innova:message", {

                    detail: event.data.message

                })

            );

        }

    });

});