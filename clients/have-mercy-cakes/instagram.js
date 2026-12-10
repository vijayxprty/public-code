const loadButton = document.getElementById("insta-enable");
const player = document.getElementById("insta-player");

loadButton.hidden = false;

loadButton.addEventListener("click", () => {
  const frame = document.createElement("iframe");
  frame.src = "https://www.instagram.com/reel/Dd_HD7vID-5/embed/";
  frame.title = "Have Mercy Cakes Instagram reel showing black, white and silver event styling";
  frame.allowFullscreen = true;
  player.insertBefore(frame, loadButton);
  loadButton.remove();
  frame.focus();
}, { once: true });
