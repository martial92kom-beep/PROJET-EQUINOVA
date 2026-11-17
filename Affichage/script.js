const avatar = document.getElementById('avatar');
const text = {
  fr: { help: "Besoin d'aide ?<br>Réveillez-moi", start: "Cliquez pour commencer", awake: "Bonjour !" },
  en: { help: "Need help?<br>Wake me up", start: "Click to start", awake: "Hello!" },
};
let lang = 'fr';

function setLang(l) {
  lang = l;
  document.getElementById('help').innerHTML = text[l].help;
  document.getElementById('start').textContent = text[l].start;
}

// Shows your animation names so you can pick the right ones
avatar.addEventListener('load', () => {
  console.log('Animations:', avatar.availableAnimations);
});

function wake() {
  document.body.classList.add('awake');
  document.getElementById('help').innerHTML = text[lang].awake;
  // Replace 'Wake' with a real animation name from the console, if you have one
  if (avatar.availableAnimations.includes('Wake')) {
    avatar.animationName = 'Wake';
    avatar.play({ repetitions: 1 });
  }
}

document.querySelectorAll('.lang button').forEach(b =>
  b.addEventListener('click', e => { e.stopPropagation(); setLang(b.dataset.lang); })
);
document.body.addEventListener('click', wake);