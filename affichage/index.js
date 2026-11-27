const stage  = document.getElementById('stage');
const avatar = document.getElementById('avatar');

avatar.addEventListener('load', () => {
  console.log('Animations:', avatar.availableAnimations);
  avatar.classList.add('visible');   // fade the avatar in
});

// If the file fails to load, show the avatar area anyway so it's never stuck hidden
avatar.addEventListener('error', () => avatar.classList.add('visible'));

function wake() {
  // Reset avatar choice so every new session starts with red
  try { localStorage.removeItem('selectedAvatar'); } catch (e) {}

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