

// ============================================
// PROJET EQUINOVA
// INTEGRATION DES SOUS-SYSTEMES
// ============================================

/* ===== Avatar choisi dans la personnalisation ===== */
const INTERFACE_AVATARS = {
  red:   "idle-avatar.glb",
  green: "idle-avatar-green.glb"
};

(function appliquerAvatarChoisi() {
  let choix = null;
  try { choix = localStorage.getItem("selectedAvatar"); } catch (e) {}

  const fichier = INTERFACE_AVATARS[choix];
  const avatar = document.getElementById("mainAvatar");
  if (fichier && avatar) avatar.src = fichier;
})();

//Reset Avatar after session ends //
(function appliquerAvatarChoisi() {
  let choix = null;
  try { choix = localStorage.getItem("selectedAvatar"); } catch (e) {}

  const fichier = INTERFACE_AVATARS[choix];
  const avatar = document.getElementById("mainAvatar");
  if (fichier && avatar) avatar.src = fichier;
})();



function ouvrirPersonalisation() {
    window.location.href = "../personalisation/index.html";
}

function allerEcranVeille() {
    window.location.href = "../affichage/index.html";
}

// ============================================
// 1. TRADUCTION CENTRALE FR/EN
// ============================================

function traduire(message) {
    if (typeof window.traduireTexte === "function") {
        return window.traduireTexte(message);
    }
    return message;
}

// ============================================
// 2. ACCES RAPIDE DE MARIEM
// ============================================

function ouvrirLiens() {
    window.location.href = "LiensAccessRapide.html";
}

// ============================================
// 3. MINUTERIE DE THOMAS
// ============================================

const timerDisplay = document.getElementById("timer");
const progressBar = document.getElementById("progressBar");

const totalTime = 180;

let remainingTime = totalTime;
let timer = null;
let sessionActive = false;
let sessionDeadline = 0;

// Demarrer la session

function startSession() {
    if (sessionActive) return;

    sessionActive = true;
    remainingTime = totalTime;
    sessionDeadline = Date.now() + totalTime * 1000;

    updateDisplay();
    clearInterval(timer);

    timer = setInterval(function () {

        remainingTime = Math.max(
            0,
            Math.ceil((sessionDeadline - Date.now()) / 1000)
        );

        updateDisplay();

        if (remainingTime <= 0) {

            resetToStart();

            alert(
                traduire(
                    "Votre temps est écoulé. Votre session est terminée."
                )
            );

            allerEcranVeille();
        }

    }, 1000);
}

// Mettre a jour la minuterie

function updateDisplay() {

    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;

    timerDisplay.textContent =
        minutes + ":" + String(seconds).padStart(2, "0");

    const percent = (remainingTime / totalTime) * 100;

    progressBar.style.width = percent + "%";

    if (percent > 50) {
        progressBar.style.backgroundColor = "#2E9D59";
    } else if (percent > 25) {
        progressBar.style.backgroundColor = "#E5A000";
    } else {
        progressBar.style.backgroundColor = "#B91C1C";
    }
}

// Demarrer la minuterie a la premiere interaction

document.querySelector(".main-content").addEventListener(
    "click",
    function (event) {

        if (event.target.closest(".bottom-action.end")) {
            return;
        }

        startSession();
    }
);

// ============================================
// 4. HISTORIQUE DE LA CONVERSATION
// ============================================

let historiqueConversation = [];

// Reception des questions transmises par Jad

window.addEventListener("innova:message", function (event) {

    const message = event.detail;

    if (
        !sessionActive ||
        typeof message?.text !== "string"
    ) return;

    const texte = message.text.trim();

    if (!texte) return;

    historiqueConversation.push({
        role: "Utilisateur",
        text: texte
    });
});

// Point de connexion reserve aux reponses de Felix

window.addEventListener("innova:response", function (event) {

    if (!sessionActive) return;

    const reponse = event.detail;

    if (typeof reponse?.text !== "string") return;

    const texte = reponse.text.trim();

    if (!texte) return;

    historiqueConversation.push({
        role: "Chatbot",
        text: texte
    });
});

// ============================================
// 5. REINITIALISATION DE SESSION
// ============================================

function resetToStart() {

    clearInterval(timer);

    timer = null;
    sessionActive = false;
    sessionDeadline = 0;
    remainingTime = totalTime;
    historiqueConversation = [];

    updateDisplay();

    fermerQR();
    fermerSOS();

    document.getElementById(
        "confirmPopup"
    ).style.display = "none";

    // Reinitialiser le module de communication de Jad

    const frame = document.getElementById(
        "communication-frame"
    );

    const bouton = document.getElementById(
        "ouvrir-communication"
    );

    if (frame) {

        frame.hidden = true;
        frame.removeAttribute("src");

    }

if (bouton) {
        mettreAJourBoutonCommunication(false);
    }

    // Informer les autres sous-systemes

    window.dispatchEvent(
        new CustomEvent("innova:session-ended")
    );
}

// ============================================
// 6. FIN DE SESSION DE THOMAS
// ============================================

function terminerSession() {

    resetToStart();

    allerEcranVeille();
}

// Annuler la fin de session

document.getElementById("cancelExit").addEventListener(
    "click",
    function () {

        document.getElementById(
            "confirmPopup"
        ).style.display = "none";

    }
);

// Confirmer la fin de session

document.getElementById("confirmExit").addEventListener(
    "click",
    function () {

        resetToStart();

        alert(
            traduire(
                "Votre session est terminée. Merci d'avoir utilisé INNOVA !"
            )
        );

        allerEcranVeille();
    }
);

// ============================================
// 7. QR CODE DE THOMAS
// ============================================

let generationQR = 0;

function ouvrirQR() {

    document.getElementById(
        "qrModal"
    ).style.display = "flex";

    generateQR();
}

function ouvrirQRCode() {

    ouvrirQR();
}

function fermerQR() {

    generationQR++;

    document.getElementById(
        "qrModal"
    ).style.display = "none";

    const canvas = document.getElementById("qrCanvas");

    const contexte = canvas.getContext("2d");

    contexte.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );
}

function generateQR() {

    const generation = ++generationQR;

    const canvas = document.getElementById("qrCanvas");

    canvas.getContext("2d").clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    // Verifier si la conversation existe

    if (historiqueConversation.length === 0) {

        alert(
            traduire("Aucune conversation à transférer.")
        );

        return;
    }

    // Recuperer les messages de la session actuelle

    const conversation =

        traduire("Conversation transférée").toUpperCase()

        + "\n\n"

        + historiqueConversation.map(message =>

            traduire(message.role) + " :\n" + message.text

        ).join("\n\n")

        + "\n\n"

        + traduire("Fin de la conversation.");

    // Conserver le site de transfert cree par Thomas

    const encodedConversation =
        encodeURIComponent(conversation);

    const url =

        "https://thomasvm27.github.io/chatbot-conversation/?conversation="

        + encodedConversation;

    // Verifier la bibliotheque QR Code

    if (typeof QRCode === "undefined") {

        alert(
            traduire(
                "La bibliothèque QR Code n'est pas disponible. Vérifiez votre connexion Internet."
            )
        );

        return;
    }

    // Generer le QR Code dans un canvas temporaire

    const canvasTemporaire = document.createElement("canvas");

    QRCode.toCanvas(

        canvasTemporaire,

        url,

        {
            width: 300
        },

        function (error) {

            if (generation !== generationQR) return;

            if (error) {

                console.error(error);

                alert(
                    traduire(
                        "Impossible de générer le code QR."
                    )
                );

                return;
            }

            canvas.width = canvasTemporaire.width;

            canvas.height = canvasTemporaire.height;

            canvas.getContext("2d").drawImage(
                canvasTemporaire,
                0,
                0
            );
        }
    );
}

// ============================================
// 8. SYSTEME SOS DE THOMAS
// ============================================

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

let holdInterval = null;

let selectedService = "";

let holdTriggered = false;

// ============================================
// 9. INFORMATIONS DES SERVICES
// ============================================

const services = {

    "Police": {

        Telephone: "911",

        Emplacement:
            "Services d'urgence du Service de police d'Ottawa"

    },

    "Ambulance": {

        Telephone: "911",

        Emplacement:
            "Services médicaux d'urgence d'Ottawa"

    },

    "Sécurité du campus": {

        Telephone: "613-562-5411",

        Emplacement:
            "Services de protection, 141 Louis-Pasteur, Université d'Ottawa"

    },

    "Aide générale": {

        Telephone: "613-562-5700",

        Emplacement:
            "InfoService, Pavillon Tabaret, 550 rue Cumberland"

    }
};

// ============================================
// 10. CERCLE DE PROGRESSION SOS
// ============================================

function updateRing(percent) {

    const offset =
        circumference - (percent / 100) * circumference;

    progressRing.style.strokeDashoffset = offset;
}

// Ouvrir la fenetre SOS

function ouvrirSOS() {

    sosModal.style.display = "flex";

    resetSystem();
}

// Demarrer le maintien de trois secondes

function startHold(event) {

    event.preventDefault();

    if (
        holdInterval ||
        startScreen.classList.contains("sos-hidden")
    ) return;

    holdTriggered = false;

    holdStart = Date.now();

    holdInterval = setInterval(function () {

        const elapsed = Date.now() - holdStart;

        const percent = Math.min(
            (elapsed / 3000) * 100,
            100
        );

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

// Annuler le maintien

function cancelHold() {

    if (holdInterval) {

        clearInterval(holdInterval);

        holdInterval = null;
    }

    if (!holdTriggered) {

        updateRing(0);
    }
}

// Evenements souris et ecran tactile

sosButton.addEventListener(
    "pointerdown",
    startHold
);

sosButton.addEventListener(
    "pointerup",
    cancelHold
);

sosButton.addEventListener(
    "pointerleave",
    cancelHold
);

sosButton.addEventListener(
    "pointercancel",
    cancelHold
);

window.addEventListener(
    "blur",
    cancelHold
);

// Empecher le menu contextuel

sosButton.addEventListener(
    "contextmenu",
    function (event) {

        event.preventDefault();
    }
);

// ============================================
// 11. CHOIX DU SERVICE SOS
// ============================================

function confirmService(service) {

    selectedService = service;

    document.getElementById("confirmText").textContent =

        "Voulez-vous vraiment afficher les informations pour : "

        + service

        + " ?";

    sosConfirmPopup.style.display = "flex";
}

// Annuler le choix

cancelButton.addEventListener(
    "click",
    function () {

        sosConfirmPopup.style.display = "none";
    }
);

// Confirmer le choix du service

confirmButton.addEventListener(
    "click",
    function () {

        sosConfirmPopup.style.display = "none";

        const info = services[selectedService];

        if (!info) return;

        menuScreen.classList.add("sos-hidden");

        infoScreen.classList.remove("sos-hidden");

        // Le dictionnaire central traduit automatiquement
        // les informations affichees en francais

        document.getElementById(
            "serviceName"
        ).textContent = selectedService;

        document.getElementById(
            "servicePhone"
        ).textContent =
            "Téléphone : " + info.Telephone;

        document.getElementById(
            "serviceLocation"
        ).textContent =
            "Emplacement : " + info.Emplacement;
    }
);

// ============================================
// 12. REINITIALISATION DU SYSTEME SOS
// ============================================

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

// Fermer la fenetre SOS

function fermerSOS() {

    cancelHold();

    resetSystem();

    sosModal.style.display = "none";
}

// ============================================
// 13. CONNEXION DES BOUTONS SOS ET QR CODE
// ============================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const boutonSOS =
            document.querySelector(".bottom-action.sos");

        const boutonQR =
            document.querySelector(".bottom-action.qr");

        if (boutonSOS) {

            boutonSOS.addEventListener("click", ouvrirSOS);
        }

        if (boutonQR) {

            boutonQR.addEventListener("click", ouvrirQRCode);
        }

        updateDisplay();
    }
);

// ============================================
// 14. CONNEXION AU MODULE DE COMMUNICATION
// DE JAD
// ============================================

const communicationURL = "http://127.0.0.1:5173";

function mettreAJourBoutonCommunication(estOuvert) {
    const bouton = document.getElementById("ouvrir-communication");
    if (!bouton) return;

    bouton.setAttribute("aria-expanded", String(estOuvert));

    const icon = bouton.querySelector("i");
    const span = bouton.querySelector("span");

    if (icon) {
        icon.className = estOuvert ? "fa-solid fa-house" : "fa-solid fa-keyboard";
    }

    if (span) {
        if (estOuvert) {
            span.textContent = "Menu Principal";
        } else {
            span.textContent = traduire("Posez-moi une question");
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {

    const frame =
        document.getElementById("communication-frame");

    const bouton =
        document.getElementById("ouvrir-communication");

    if (!frame || !bouton) return;

    // Synchronisation de la langue FR/EN

    const synchroniser = () => {
        if (!frame.hasAttribute("src")) return;

        frame.contentWindow?.postMessage({
            type: "innova:language",
            langue: document.documentElement.lang,
            hideQuestionHeader: true
        }, communicationURL);
    };

    // Afficher ou masquer le module de communication

bouton.addEventListener("click", () => {

      frame.hidden = !frame.hidden;
      mettreAJourBoutonCommunication(!frame.hidden);

      if (!frame.hidden && !frame.hasAttribute("src")) {

          frame.src = communicationURL + "/?embedded=1";

      } else if (!frame.hidden) {

          synchroniser();
      }
  });

    // Synchroniser la langue au chargement

    frame.addEventListener(
        "load",
        synchroniser
    );

    // Synchroniser apres un changement FR/EN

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

        // Ajuster uniquement l'iframe de Communication à son contenu réel.
        if (
            event.data?.type === "innova:resize" &&
            typeof event.data.height === "number" &&
            Number.isFinite(event.data.height)
        ) {
            const hauteur = Math.min(410, Math.max(120, Math.ceil(event.data.height)));
            frame.style.height = hauteur + "px";
        }

        // Preparation de la connexion avec l'IA de Felix

        // Connexion avec l'IA de Felix (/ask) et renvoi vers ResponseVoice

        if (
            sessionActive &&
            frame.hasAttribute("src") &&
            event.data?.type === "innova:message" &&
            typeof event.data.message?.text === "string"
        ) {
            const msg = event.data.message;
            const texteQuestion = msg.text.trim();
            const langueQuestion = msg.language === "en" ? "en" : "fr";

            if (!texteQuestion) return;

            window.dispatchEvent(
                new CustomEvent("innova:message", {
                    detail: msg
                })
            );

            fetch("http://127.0.0.1:8000/ask", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    text: texteQuestion,
                    language: langueQuestion
                })
            })
                .then((res) => {
                    if (!res.ok) throw new Error("HTTP " + res.status);
                    return res.json();
                })
                .then((data) => {
                    const texteReponse = typeof data?.answer === "string" ? data.answer.trim() : "";
                    if (!texteReponse) return;

                    window.dispatchEvent(
                        new CustomEvent("innova:response", {
                            detail: { text: texteReponse, language: langueQuestion }
                        })
                    );

                    frame.contentWindow?.dispatchEvent(
                        new CustomEvent("innova:reply", {
                            detail: {
                                id: String(Date.now()),
                                text: texteReponse,
                                language: langueQuestion
                            }
                        })
                    );
                })
                .catch((err) => {
                    console.error("Erreur appel /ask:", err);
                });
        }
    });
});

// ============================================
// 15. AJOUT - QUESTIONS PREDEFINIES
// ============================================

document.addEventListener("DOMContentLoaded", () => {

    const cle = "innova:quick-question";

    const frame = document.getElementById("communication-frame");

    const bouton = document.getElementById("ouvrir-communication");

    if (!frame || !bouton) return;

    let question;

    try {
        question = JSON.parse(sessionStorage.getItem(cle) || "null");
    }
    catch {
        return;
    }

    if (
        !question ||
        typeof question.text !== "string" ||
        !question.text.trim() ||
        !["fr", "en"].includes(question.language)
    ) return;

    const transmettre = () => {

        if (!question || !sessionActive) return;

        frame.contentWindow?.postMessage({
            type: "innova:quick-question",
            question
        }, communicationURL);
    };

    window.addEventListener("message", event => {

        if (
            event.origin !== communicationURL ||
            event.source !== frame.contentWindow
        ) return;

        if (event.data?.type === "innova:quick-ready") {

            transmettre();
        }

        if (event.data?.type === "innova:quick-accepted" && question) {

            question = null;

            sessionStorage.removeItem(cle);
        }
    });

    window.addEventListener("innova:session-ended", () => {

        question = null;

        sessionStorage.removeItem(cle);
    });

    frame.addEventListener("load", transmettre);

    startSession();

    if (frame.hidden) bouton.click();

    else transmettre();
});

// ============================================
// 16. AVATAR QUI PARLE (RED & GREEN)
// ============================================
(function () {
  const FICHIERS_AVATAR = {
    red: {
      idle: "idle-avatar.glb",
      talking: "Talking animation.glb"
    },
    green: {
      idle: "idle-avatar-green.glb",
      talking: "Green-Avatar-Talking.glb"
    }
  };

  const FADE_MS = 250;
  let timerRetourRepos = null;
  let timerSwap = null;

  function lireChoixAvatar() {
    try {
      return localStorage.getItem("selectedAvatar") === "green" ? "green" : "red";
    } catch (e) {
      return "red";
    }
  }

  function chargerModeleAvatar(estEnTrainDeParler) {
    const avatar = document.getElementById("mainAvatar");
    if (!avatar) return;

    if (timerSwap) {
      clearTimeout(timerSwap);
      timerSwap = null;
    }

    const choix = lireChoixAvatar();
    const pair = FICHIERS_AVATAR[choix] || FICHIERS_AVATAR.red;
    const fichierCible = estEnTrainDeParler ? pair.talking : pair.idle;

    avatar.setAttribute("autoplay", "");
    avatar.autoplay = true;
    avatar.style.transition = `opacity ${FADE_MS}ms ease`;

    const srcActuel = avatar.getAttribute("src") || "";
    if (srcActuel === fichierCible) {
      avatar.style.opacity = "1";
      try {
        if (typeof avatar.play === "function") avatar.play();
      } catch (e) {}
      return;
    }

    // Light dip (0.35 instead of 0) so the transition stays subtle and never blanks out the area
    avatar.style.opacity = "0.35";

    timerSwap = setTimeout(function () {
      timerSwap = null;
      avatar.setAttribute("src", fichierCible);

      const restaurer = function () {
        try {
          if (typeof avatar.currentTime === "number") avatar.currentTime = 0;
          if (typeof avatar.play === "function") avatar.play();
        } catch (e) {}
        avatar.style.opacity = "1";
      };

      avatar.addEventListener("load", restaurer, { once: true });
      setTimeout(restaurer, 180);
    }, FADE_MS);
  }

  function calculerDureeParoleMs(texte) {
    const nbCaracteres = typeof texte === "string" ? texte.trim().length : 0;
    return Math.min(12000, Math.max(3000, nbCaracteres * 70));
  }

  window.avatarParle = function (estEnTrainDeParler, dureeMs) {
    try {
      if (timerRetourRepos) {
        clearTimeout(timerRetourRepos);
        timerRetourRepos = null;
      }

      const parle = Boolean(estEnTrainDeParler);
      chargerModeleAvatar(parle);

      if (parle) {
        const delai = typeof dureeMs === "number" && dureeMs > 0 ? dureeMs : 5000;
        timerRetourRepos = setTimeout(function () {
          timerRetourRepos = null;
          chargerModeleAvatar(false);
        }, delai);
      }
    } catch (e) {
      console.error("Erreur window.avatarParle:", e);
    }
  };

  window.addEventListener("innova:response", function (event) {
    const texte = event.detail?.text;
    if (typeof texte === "string" && texte.trim()) {
      window.avatarParle(true, calculerDureeParoleMs(texte));
    }
  });

  window.addEventListener("innova:message", function () {
    window.avatarParle(false);
  });

  window.addEventListener("innova:session-ended", function () {
    window.avatarParle(false);
  });
})();


// ============================================
// 17. ANIMATIONS AU CLIC (WAVE & PUSHUP -> IDLE)
// ============================================
(function () {
  const FICHIERS_CLIC = {
    red: {
      idle: "idle-avatar.glb",
      wave: "wave-red.glb",
      pushup: "pushup-red.glb"
    },
    green: {
      idle: "idle-avatar-green.glb",
      wave: "wave-green.glb",
      pushup: "pushup-green.glb"
    }
  };

  // Ordre des animations au clic (alterne wave puis pushup, ou ajoutez d'autres cles)
  const SEQUENCE_CLIC = ["wave", "pushup"];
  const DUREE_ANIMATION_CLIC_MS = 6500;

  let indexSequence = 0;
  let timerRetourRepos = null;
  let animationClicActive = false;

  function lireChoixAvatar() {
    try {
      return localStorage.getItem("selectedAvatar") === "green" ? "green" : "red";
    } catch (e) {
      return "red";
    }
  }

  function definirModeleSansFondu(fichierCible) {
    const avatar = document.getElementById("mainAvatar");
    if (!avatar || !fichierCible) return;

    avatar.style.transition = "none";
    avatar.style.opacity = "1";
    avatar.setAttribute("autoplay", "");
    avatar.autoplay = true;

    if (avatar.getAttribute("src") !== fichierCible) {
      avatar.setAttribute("src", fichierCible);
    }

    try {
      if (typeof avatar.currentTime === "number") avatar.currentTime = 0;
      if (typeof avatar.play === "function") avatar.play();
    } catch (e) {}
  }

  function revenirRepos() {
    if (timerRetourRepos) {
      clearTimeout(timerRetourRepos);
      timerRetourRepos = null;
    }
    animationClicActive = false;
    if (window.innovaAvatarEstEnTrainDeParler) return;

    const choix = lireChoixAvatar();
    const pair = FICHIERS_CLIC[choix] || FICHIERS_CLIC.red;
    definirModeleSansFondu(pair.idle);
  }

  function jouerAnimationAuClic() {
    // Ne pas couper si l'avatar est deja en train de repondre vocalement
    if (window.innovaAvatarEstEnTrainDeParler) return;

    if (timerRetourRepos) {
      clearTimeout(timerRetourRepos);
      timerRetourRepos = null;
    }

    const choix = lireChoixAvatar();
    const pair = FICHIERS_CLIC[choix] || FICHIERS_CLIC.red;
    const cleAnimation = SEQUENCE_CLIC[indexSequence % SEQUENCE_CLIC.length];
    indexSequence++;

    const fichierAnimation = pair[cleAnimation] || pair.wave;
    animationClicActive = true;
    definirModeleSansFondu(fichierAnimation);

    timerRetourRepos = setTimeout(function () {
      timerRetourRepos = null;
      revenirRepos();
    }, DUREE_ANIMATION_CLIC_MS);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const avatar = document.getElementById("mainAvatar");
    if (!avatar) return;

    avatar.style.cursor = "pointer";
    avatar.addEventListener("click", function (event) {
      event.stopPropagation();
      jouerAnimationAuClic();
    });
  });

  // Si une reponse arrive ou si la session se termine, annule l'animation au clic
  window.addEventListener("innova:response", function (event) {
    const texte = event.detail?.text;
    if (typeof texte === "string" && texte.trim()) {
      if (timerRetourRepos) {
        clearTimeout(timerRetourRepos);
        timerRetourRepos = null;
      }
      animationClicActive = false;
    }
  });

  window.addEventListener("innova:session-ended", function () {
    revenirRepos();
  });
})();