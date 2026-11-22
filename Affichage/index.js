const avatar = document.getElementById('avatar');
const stage = document.getElementById('stage');
const fadeOverlay = document.getElementById('fade-overlay');

let isNavigating = false;

if (avatar) {
  avatar.addEventListener('load', () => {
    avatar.classList.add('is-loaded');
    console.log('Animations:', avatar.availableAnimations);
  });
}

function goToActiveScreen() {
  if (isNavigating) return;
  isNavigating = true;

  document.body.classList.add('awake');

  if (avatar && avatar.availableAnimations && avatar.availableAnimations.includes('Wake')) {
    avatar.animationName = 'Wake';
    avatar.play({ repetitions: 1 });
  }

  if (fadeOverlay) {
    fadeOverlay.classList.add('is-fading');
    setTimeout(() => {
      window.location.href = '../interfaceCombinees/index.html';
    }, 350);
  } else {
    window.location.href = '../interfaceCombinees/index.html';
  }
}

if (stage) {
  stage.addEventListener('click', goToActiveScreen);
}