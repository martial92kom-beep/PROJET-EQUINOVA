const stage  = document.getElementById('stage');
const avatar = document.getElementById('avatar');

avatar.addEventListener('load', () => {
  console.log('Animations:', avatar.availableAnimations);
});

function wake() {
  stage.classList.add('awake');
  if (avatar.availableAnimations && avatar.availableAnimations.includes('Wake')) {
    avatar.animationName = 'Wake';
    avatar.play({ repetitions: 1 });
  }

  setTimeout(() => {
    window.location.href = '../interface-utilisateur/index.html';
  }, 800);
}

stage.addEventListener('click', wake);