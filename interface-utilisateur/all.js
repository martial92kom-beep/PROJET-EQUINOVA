// Ouvrir la page de connexion
//function ouvrirConnexion() {
  //  window.location.href = "connexion.html";
//}

// Ouvrir la page des accès rapides
function ouvrirLiens() {
    window.location.href = "LiensAccessRapide.html";
}
function terminerSession() {

    let confirmation = confirm("Voulez-vous vraiment terminer votre session ?");

    if (confirmation) {

        alert("Votre session est terminée. Merci d'avoir utilisé INNOVA !");

        // Recharger la page principale
        window.location.href = "index.html";

    }
}
