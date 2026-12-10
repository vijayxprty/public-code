const filters = document.querySelector("[data-counter-filters]");
const products = [...document.querySelectorAll("[data-counter-item]")];
const results = document.querySelector("[data-counter-status]");

filters.hidden = false;
filters.addEventListener("click", (event) => {
  const selected = event.target.closest("[data-counter-filter]");
  if (!selected) return;

  const category = selected.dataset.counterFilter;
  for (const button of filters.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button === selected));
  }
  for (const item of products) {
    item.hidden = category !== "all" && item.dataset.counterItem !== category;
  }
  const count = products.filter((item) => !item.hidden).length;
  results.textContent = `${count} menu ${count === 1 ? "item" : "items"} shown.`;
});

const stage = document.querySelector(".cake-stage");
const slides = [...stage.querySelectorAll("[data-cake-slide]")];
const controls = stage.querySelector("[data-cake-controls]");
const index = stage.querySelector("[data-cake-index]");
const status = stage.querySelector("[data-cake-status]");
const ambientScene = stage.closest("[data-ambient]");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let current = 0;
let interval;

function showCake(position, announce) {
  current = (position + slides.length) % slides.length;
  slides.forEach((slide, position) => {
    slide.hidden = position !== current;
  });
  index.textContent = `${current + 1} / ${slides.length}`;
  if (announce) status.textContent = slides[current].querySelector("figcaption").textContent;
}

function scheduleCakeRotation() {
  clearInterval(interval);
  if (!ambientScene.hasAttribute("data-ambient-active") || document.hidden || reducedMotion.matches || stage.matches(":hover, :focus-within")) return;
  interval = setInterval(() => showCake(current + 1, false), 5200);
}

controls.hidden = false;
controls.addEventListener("click", (event) => {
  const step = event.target.closest("[data-cake-step]");
  if (!step) return;
  showCake(current + Number(step.dataset.cakeStep), true);
  scheduleCakeRotation();
});
ambientScene.addEventListener("ambientstatechange", scheduleCakeRotation);
reducedMotion.addEventListener("change", scheduleCakeRotation);
for (const type of ["mouseenter", "mouseleave", "focusin", "focusout"]) {
  stage.addEventListener(type, () => requestAnimationFrame(scheduleCakeRotation));
}
document.addEventListener("visibilitychange", scheduleCakeRotation);
scheduleCakeRotation();
