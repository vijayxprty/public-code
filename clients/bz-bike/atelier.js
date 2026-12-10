const bicycle = document.querySelector('[name="service"]');
const hint = document.querySelector('#bike-hint');
const options = [...document.querySelectorAll('[data-bike-choice]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const descriptions = {
  'Vélo de route': 'Pour un vélo de route, indiquez où vous êtes et ce que vous ressentez en roulant, par exemple un bruit ou un dérailleur qui saute.',
  VTT: 'Pour un VTT, précisez le terrain, la zone qui vous pose problème et les chocs ou incidents qui ont précédé la panne.',
  'Vélo électrique': 'Pour un vélo électrique, ajoutez la marque et le modèle, et recopiez le message qui s’affiche si vous voyez un code d’erreur.',
  Trottinette: 'Pour une trottinette, indiquez le modèle et si le souci concerne le freinage, une roue, la direction ou l’assistance électrique.',
};

function showBicycle(value) {
  bicycle.value = value;
  for (const option of options) option.setAttribute('aria-pressed', String(option.dataset.bikeChoice === value));
  hint.textContent = descriptions[value];
  if (!reducedMotion.matches) hint.animate([{ opacity: .6, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 240, easing: 'ease-out' });
}

for (const option of options) option.addEventListener('click', () => showBicycle(option.dataset.bikeChoice));
bicycle.addEventListener('change', () => showBicycle(bicycle.value));
