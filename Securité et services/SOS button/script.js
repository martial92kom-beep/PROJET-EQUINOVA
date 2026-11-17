const sosButton = document.getElementById("sosButton");

const startScreen = document.getElementById("startScreen");
const menuScreen = document.getElementById("menuScreen");
const infoScreen = document.getElementById("infoScreen");

const confirmPopup =
document.getElementById("confirmPopup");

const cancelButton =
document.getElementById("cancelButton");

const confirmButton =
document.getElementById("confirmButton");

const progressRing =
document.getElementById("progressRing");

const radius = 110;
const circumference = 2 * Math.PI * radius;

progressRing.style.strokeDasharray =
circumference;

progressRing.style.strokeDashoffset =
circumference;

let holdStart;
let interval;

let selectedService = "";

const services = {

    Police: {
        Téléphone: "911",
        Emplacement: "Les services d'urgence envoyés par le Service de police d'Ottawa"
    },

    Ambulance: {
        Téléphone: "911",
        Emplacement: "Les services médicaux d'urgence envoyés par le Service paramédical d'Ottawa"
    },

    "Sécurité du campus": {
        Téléphone: "613-562-5411",
        Emplacement: "Services de protection, 141 Louis-Pasteur, Université d'Ottawa"
    },

    "Aide générale": {
        Téléphone: "613-562-5700",
        Emplacement: "InfoService, Pavillon Tabaret, 550 rue Cumberland"
    }

};

function updateRing(percent)
{
    const offset =
        circumference -
        (percent / 100) * circumference;

    progressRing.style.strokeDashoffset =
        offset;
}

function startHold()
{
    holdStart = Date.now();

    interval = setInterval(() =>
    {
        let elapsed =
            Date.now() - holdStart;

        let percent =
            (elapsed / 3000) * 100;

        updateRing(percent);

        if(elapsed >= 3000)
        {
            clearInterval(interval);

            startScreen.classList.add("hidden");
            menuScreen.classList.remove("hidden");
        }

    },20);
}

function cancelHold()
{
    clearInterval(interval);

    updateRing(0);
}

sosButton.addEventListener(
    "mousedown",
    startHold
);

sosButton.addEventListener(
    "mouseup",
    cancelHold
);

sosButton.addEventListener(
    "mouseleave",
    cancelHold
);

function confirmService(service)
{
    selectedService = service;

    document.getElementById(
        "confirmText"
    ).innerText =
        "Voulez-vous contacter : " +
        service +
        " ?";

    confirmPopup.style.display =
        "flex";
}

cancelButton.addEventListener(
    "click",
    function()
    {
        confirmPopup.style.display =
            "none";
    }
);

confirmButton.addEventListener(
    "click",
    function()
    {
        confirmPopup.style.display =
            "none";

        let info =
            services[selectedService];

        menuScreen.classList.add(
            "hidden"
        );

        infoScreen.classList.remove(
            "hidden"
        );

        document.getElementById(
            "serviceName"
        ).innerText =
            selectedService;

        document.getElementById(
            "servicePhone"
        ).innerText =
            "Téléphone : " +
            info.Téléphone;

        document.getElementById(
            "serviceLocation"
        ).innerText =
            "Emplacement : " +
            info.Emplacement;
    }
);

function resetSystem()
{
    infoScreen.classList.add("hidden");

    startScreen.classList.remove("hidden");

    updateRing(0);
}
