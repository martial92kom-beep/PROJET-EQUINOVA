
// ============================================
// PROJET EQUINOVA
// Connexion des fonctions de l'interface
// ============================================


// Ouvrir la page de connexion
// function ouvrirConnexion() {
//     window.location.href = "connexion.html";
// }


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
