const filters = document.querySelector("[data-occasion-filter]");
const flowers = [...document.querySelectorAll("[data-flower-for]")];
const status = document.querySelector("[data-occasion-status]");
const descriptions = {
  all: "Four arrangement ideas, from hand-tied flowers to garden ceremonies.",
  celebrate: "Two hand-tied bouquets for the occasion.",
  thank: "Two thoughtful ways to say thank you.",
  gather: "One starting point for a ceremony or gathering."
};

filters.hidden = false;
filters.addEventListener("change", (event) => {
  const occasion = event.target.value;
  for (const flower of flowers) {
    const matched = flower.dataset.flowerFor.split(" ").includes(occasion);
    flower.hidden = occasion !== "all" && !matched;
  }
  status.textContent = descriptions[occasion];
});
