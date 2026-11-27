/* ================= SETTINGS ================= */
const BACK_URL = "../interface-utilisateur/index.html"; // path to Interface utilisateur

// Put your .glb files in the same folder as this page, or change the paths here
const AVATARS = {
  red: {
    still:   "still-avatar-red.glb",
    animate: "avatar-red-animate.glb"
  },
  green: {
    still:   "still-avatar-green.glb",
    animate: "avatar-green-animate.glb"
  }
};

const TEXT = {
  fr: { title: "Choisis ton avatar", confirm: "Confirmer la sélection", confirmed: "Sélection confirmée!", back: "Retour" },
  en: { title: "Choose your avatar", confirm: "Confirm selection",      confirmed: "Selection confirmed!", back: "Back" }
};
/* ============================================ */

const slotRed    = document.getElementById("slot-red");
const slotGreen  = document.getElementById("slot-green");
const modelRed   = document.getElementById("model-red");
const modelGreen = document.getElementById("model-green");
const confirmBtn = document.getElementById("confirm");

let selected  = null;   // "red" or "green"
let confirmed = false;

/* ---------- Language ---------- */
function getLang() { return localStorage.getItem("lang") || "fr"; }

function updateText() {
  const t = TEXT[getLang()] || TEXT.fr;
  document.documentElement.lang = getLang();
  document.getElementById("title").textContent = t.title;
  document.getElementById("back").textContent  = t.back;
  confirmBtn.textContent = confirmed ? t.confirmed : t.confirm;
}

/* ---------- Avatar animations ---------- */
// "Still" = the idle animation, looping
function showStill(model, key) {
  model.setAttribute("autoplay", "");   // autoplay loops the GLB's animation
  model.src = AVATARS[key].still;
}

// Play the animated GLB once, then go back to idle
function playAnimation(model, key) {
  const goBack = () => showStill(model, key);
  model.removeAttribute("autoplay");
  model.addEventListener("finished", goBack, { once: true });
  model.addEventListener("load", () => model.play({ repetitions: 1 }), { once: true });
  model.src = AVATARS[key].animate;
}

function avatarRedAnimate()   { playAnimation(modelRed,   "red"); }
function avatarGreenAnimate() { playAnimation(modelGreen, "green"); }

/* ---------- Selecting (click on a box = preview) ---------- */
function selectAvatar(key) {
  selected  = key;
  confirmed = false;
  slotRed.classList.toggle("selected",   key === "red");
  slotGreen.classList.toggle("selected", key === "green");
  confirmBtn.classList.remove("confirmed");
  updateText();

  if (key === "red")   avatarRedAnimate();
  if (key === "green") avatarGreenAnimate();
}

slotRed.addEventListener("click",   () => selectAvatar("red"));
slotGreen.addEventListener("click", () => selectAvatar("green"));

/* ---------- Confirm ---------- */
function confirmSelection() {
  if (!selected) return;
  confirmed = true;
  confirmBtn.classList.add("confirmed");
  updateText();
  // TODO later: send the choice to the main page.
  // For now it's saved here so the main page can read it:
  localStorage.setItem("selectedAvatar", selected);
}
confirmBtn.addEventListener("click", confirmSelection);

/* ---------- Back ---------- */
document.getElementById("back").addEventListener("click", () => {
  window.location.href = BACK_URL;
});

/* ---------- Start ---------- */
showStill(modelRed,   "red");
showStill(modelGreen, "green");
updateText();

