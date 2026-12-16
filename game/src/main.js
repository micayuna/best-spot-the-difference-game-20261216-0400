// main.js — boot Sunrise Safari, fit the 1280×480 stage to the window,
// wire the keyboard, and honour ?shot=cover|play|zoom|map screenshot states.
import { SafariGame } from './game.js';

const app = document.getElementById('app');
function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  app.style.transform = `scale(${scale})`;
  app.style.marginTop = `${Math.max(0, (window.innerHeight - 480 * scale) / 2)}px`;
}
window.addEventListener('resize', fitStageToWindow);
fitStageToWindow();

const game = new SafariGame(
  document.getElementById('game'),
  document.getElementById('hud'),
  document.getElementById('overlay'),
  document.getElementById('status'),
);
window.addEventListener('keydown', (event) => {
  if (['h', 'z', 'p', 'r', 'm'].includes(event.key.toLowerCase())) event.preventDefault();
  game.handleKey(event.key);
});

const shot = new URLSearchParams(location.search).get('shot');
if (shot) game.applyShotPreset(shot);

// Inspection surface for automated play-tests.
window.__safari = game;
