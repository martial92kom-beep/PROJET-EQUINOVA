const startScreen =
document.getElementById("startScreen");

const sessionScreen =
document.getElementById("sessionScreen");

const timerDisplay =
document.getElementById("timer");

const progressBar =
document.getElementById("progressBar");

const endButton =
document.getElementById("endButton");

const confirmPopup =
document.getElementById("confirmPopup");

const cancelExit =
document.getElementById("cancelExit");

const confirmExit =
document.getElementById("confirmExit");

let timer;
let remainingTime = 180;

function startSession()
{
    startScreen.style.display = "none";

    sessionScreen.style.display = "flex";

    remainingTime = 180;

    updateDisplay();

    clearInterval(timer);

    timer = setInterval(() =>
    {
        remainingTime--;

        updateDisplay();

        if(remainingTime <= 0)
        {
            resetToStart();
        }

    },1000);
}

function updateDisplay()
{
    const minutes =
        Math.floor(remainingTime / 60);

    const seconds =
        remainingTime % 60;

    timerDisplay.textContent =
        minutes + ":" +
        String(seconds).padStart(2,"0");

    const percent =
        (remainingTime / 180) * 100;

    progressBar.style.width =
        percent + "%";
}

function resetToStart()
{
    clearInterval(timer);

    sessionScreen.style.display = "none";

    startScreen.style.display = "flex";

    confirmPopup.style.display = "none";

    timerDisplay.textContent = "3:00";

    progressBar.style.width = "100%";
}

startScreen.addEventListener(
    "click",
    startSession
);

endButton.addEventListener(
    "click",
    function()
    {
        confirmPopup.style.display = "flex";
    }
);

cancelExit.addEventListener(
    "click",
    function()
    {
        confirmPopup.style.display = "none";
    }
);

confirmExit.addEventListener(
    "click",
    function()
    {
        resetToStart();
    }
);