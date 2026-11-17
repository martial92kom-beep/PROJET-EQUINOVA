const stage  = document.getElementById('stage');
const avatar = document.getElementById('avatar');

avatar.addEventListener('load', () => {
  console.log('Animations:', avatar.availableAnimations);
});

function wake() {
  stage.classList.add('awake');
  if (avatar.availableAnimations.includes('Wake')) {
    avatar.animationName = 'Wake';
    avatar.play({ repetitions: 1 });
  }
}

stage.addEventListener('click', wake);