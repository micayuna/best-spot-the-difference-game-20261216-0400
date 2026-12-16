// main.js — wiring only: input, animation loop, zoom lens, demo modes.
// Rules in game.js, painting in render.js, DOM in hud.js, data in scenes.js.

import { LEVELS } from './scenes.js';
import {
  createGame, clickAt, useHint, tick, leftCount,
  loadProgress, saveProgress, recordWin, dailyLevelIndex,
} from './game.js';
import { drawScene } from './render.js';
import { updateHUD, toast, comboPop, buildMap, showWin, hideOverlays, setToggle } from './hud.js';
import { sfx, setSound, soundOn } from './audio.js';

const $ = id => document.getElementById(id);
const cvA = $('cvA'), cvB = $('cvB');
const ctxA = cvA.getContext('2d'), ctxB = cvB.getContext('2d');
const params = new URLSearchParams(location.search);
const demo = params.get('demo'); // cover | map | zoom | win — deterministic shots

let progress = loadProgress();
setSound(progress.sound !== false);
$('btnSound').textContent = soundOn() ? '🔊' : '🔇';

let game = createGame(0, { mode: 'timed' });
let zoomOn = false;
let lastTickSecond = -1;

function startLevel(idx, opts = {}) {
  game = createGame(idx, { mode: opts.mode || game.mode, daily: !!opts.daily });
  hideOverlays();
  updateHUD(game, progress);
  draw(performance.now() / 1000);
}

function draw(t) {
  const frozen = !!demo;
  const time = frozen ? 0.6 : t;
  const base = { t: time, found: game.found, hint: game.hintIdx };
  drawScene(ctxA, cvA.width, cvA.height, game.level, 0,
    { ...base, miss: game.missMark?.side === 0 ? game.missMark : null });
  drawScene(ctxB, cvB.width, cvB.height, game.level, 1,
    { ...base, miss: game.missMark?.side === 1 ? game.missMark : null });
}

let lastFrame = performance.now();
let lastDraw = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!demo) {
    const event = tick(game, dt);
    if (event === 'timeout') {
      sfx.lose();
      updateHUD(game, progress);
      showWin(game, progress);
    }
    const sec = Math.ceil(game.timeLeft);
    if (game.mode === 'timed' && !game.over && sec <= 5 && sec !== lastTickSecond) {
      lastTickSecond = sec; sfx.tick();
    }
    updateHUD(game, progress);
  }
  // Dense painted scenes: ~30fps is plenty for twinkle/bob and keeps
  // clicks and the zoom lens responsive on modest hardware.
  if (now - lastDraw >= 33) { lastDraw = now; draw(now / 1000); }
  requestAnimationFrame(loop);
}

/* ------------------------------ clicking ------------------------------ */

function panelClick(canvas, side) {
  canvas.addEventListener('pointerdown', e => {
    if (demo) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const res = clickAt(game, x, y, side, canvas.width / canvas.height);
    if (res.type === 'found') {
      sfx.found(res.combo);
      comboPop(`+${res.gained}${res.combo > 1 ? `  COMBO ×${res.combo}` : ''}`, e.clientX, e.clientY);
      if (game.won) {
        recordWin(progress, game);
        sfx.win();
        setTimeout(() => showWin(game, progress), 650);
      } else if (leftCount(game) === 1) toast('🔥 One difference left!');
    } else if (res.type === 'miss') {
      sfx.wrong();
      toast(game.mode === 'timed' ? '✕ Not there — −40 pts, −5s' : '✕ Not there — −40 pts', 1400);
    } else if (res.type === 'already') {
      toast('✓ Already found that one', 1100);
    }
    updateHUD(game, progress);
    draw(performance.now() / 1000);
  });
}
panelClick(cvA, 0);
panelClick(cvB, 1);

/* ------------------------------ zoom lens ------------------------------ */

const lens = $('lens'), lensCtx = $('lensCv').getContext('2d');
function moveLens(clientX, clientY, canvas) {
  const stage = $('stage').getBoundingClientRect();
  const r = canvas.getBoundingClientRect();
  const nx = (clientX - r.left) / r.width, ny = (clientY - r.top) / r.height;
  lens.style.left = `${clientX - stage.left}px`;
  lens.style.top = `${clientY - stage.top}px`;
  // Lens shows a 230px-wide window magnified 2.2×, so the source crop is
  // (230 / 2.2) CSS px wide, converted into canvas pixels.
  const ZOOM = 2.2;
  const cropW = Math.min(canvas.width, (230 / ZOOM) * (canvas.width / r.width));
  const sx = Math.max(0, Math.min(canvas.width - cropW, nx * canvas.width - cropW / 2));
  const sy = Math.max(0, Math.min(canvas.height - cropW, ny * canvas.height - cropW / 2));
  lensCtx.clearRect(0, 0, 460, 460);
  lensCtx.drawImage(canvas, sx, sy, cropW, cropW, 0, 0, 460, 460);
}
[cvA, cvB].forEach(canvas => {
  canvas.addEventListener('pointermove', e => { if (zoomOn) { lens.hidden = false; moveLens(e.clientX, e.clientY, canvas); } });
  canvas.addEventListener('pointerleave', () => { if (!demo) lens.hidden = true; });
});
function setZoom(on) {
  zoomOn = on;
  setToggle('btnZoom', on);
  if (!on) lens.hidden = true;
  else toast('🔍 Zoom lens on — hover either picture (2.2×)', 1800);
}

/* ------------------------------ toolbar ------------------------------ */

$('btnHint').addEventListener('click', () => {
  const idx = useHint(game);
  if (idx == null) { toast(game.hintsLeft <= 0 ? '💡 No hints left this level' : '💡 Nothing left to hint'); return; }
  sfx.hint();
  toast(`💡 Hint: look for the pulsing ring (−30 pts)`, 2000);
  updateHUD(game, progress);
});
$('btnZoom').addEventListener('click', () => { sfx.click(); setZoom(!zoomOn); });
$('btnMode').addEventListener('click', () => {
  sfx.click();
  const mode = game.mode === 'timed' ? 'relax' : 'timed';
  startLevel(game.levelIdx, { mode, daily: game.daily });
  toast(mode === 'timed' ? '⏱ Timed mode — 120 seconds, time bonus!' : '🌙 Relax mode — no clock, just looking');
});
$('btnDaily').addEventListener('click', () => {
  sfx.click();
  const idx = dailyLevelIndex();
  startLevel(idx, { daily: true });
  toast(`📅 Daily challenge: ${LEVELS[idx].title} — same scene for everyone today`, 3200);
});
function openMap() {
  buildMap(progress, game.levelIdx, i => { sfx.click(); startLevel(i); });
  $('mapOverlay').hidden = false;
}
$('btnMap').addEventListener('click', () => { sfx.click(); openMap(); });
$('btnPause').addEventListener('click', () => {
  if (game.over) return;
  game.paused = true; sfx.click();
  $('pauseOverlay').hidden = false;
});
$('btnResume').addEventListener('click', () => { game.paused = false; hideOverlays(); sfx.click(); });
$('btnRestart').addEventListener('click', () => { sfx.click(); startLevel(game.levelIdx, { daily: game.daily }); });
$('btnPauseMap').addEventListener('click', () => { game.paused = false; hideOverlays(); openMap(); });
$('btnSound').addEventListener('click', () => {
  setSound(!soundOn());
  progress.sound = soundOn(); saveProgress(progress);
  $('btnSound').textContent = soundOn() ? '🔊' : '🔇';
  if (soundOn()) sfx.click();
});
document.querySelectorAll('[data-close]').forEach(btn =>
  btn.addEventListener('click', () => { $(btn.dataset.close).hidden = true; sfx.click(); }));

$('btnNext').addEventListener('click', () => {
  sfx.click();
  startLevel((game.levelIdx + 1) % LEVELS.length);
});
$('btnReplay').addEventListener('click', () => { sfx.click(); startLevel(game.levelIdx, { daily: game.daily }); });
$('btnWinMap').addEventListener('click', () => { hideOverlays(); openMap(); });

document.addEventListener('keydown', e => {
  if (demo) return;
  if (e.key === 'h' || e.key === 'H') $('btnHint').click();
  if (e.key === 'z' || e.key === 'Z') $('btnZoom').click();
  if (e.key === 'm' || e.key === 'M') $('btnMap').click();
  if (e.key === 'Escape') { hideOverlays(); game.paused = false; }
});

/* --------------------------- demo / screenshots --------------------------- */
// Deterministic states for the dossier shots (1280×720). Time is frozen,
// the dragon scene shows real progress: rings, counter, combo, clock.
function setupDemo() {
  if (!demo) return;
  game = createGame(0, { mode: 'timed' });
  if (demo === 'cover' || demo === 'zoom') {
    game.found = new Set([0, 1, 2]);       // 3 found → LEFT 4
    game.score = 1250;
    game.combo = 3;
    game.timeLeft = 107;                    // 1:47 on the clock
    game.elapsed = 13;
    game.hintsLeft = 2;
  }
  updateHUD(game, progress);
  draw(0.6);
  if (demo === 'map') openMap();
  if (demo === 'win') {
    game.found = new Set([0, 1, 2, 3, 4, 5, 6]);
    game.score = 2480; game.combo = 4; game.elapsed = 74; game.timeLeft = 46;
    game.over = true; game.won = true; game.mistakes = 1;
    updateHUD(game, progress);
    draw(0.6);
    showWin(game, progress);
  }
  if (demo === 'zoom') {
    setZoom(true);
    requestAnimationFrame(() => {
      const r = cvB.getBoundingClientRect();
      // Park the lens over the dragon's head on the CHANGED panel.
      moveLens(r.left + r.width * 0.8, r.top + r.height * 0.3, cvB);
      lens.hidden = false;
    });
  }
}

setupDemo();
updateHUD(game, progress);
requestAnimationFrame(loop);
