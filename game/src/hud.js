// hud.js — DOM mirror of game state: counters, chips, toasts, level map,
// win/pause sheets. No rules live here; game.js decides, hud.js displays.

import { LEVELS, DIFFS_PER_LEVEL } from './scenes.js';
import { leftCount, displaySeconds, fmtTime, starRating } from './game.js';
import { drawThumb } from './render.js';

const $ = id => document.getElementById(id);
let toastTimer = null;

export function toast(msg, ms = 2400) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}

export function comboPop(text, x, y) {
  const stage = $('stage'), el = $('comboPop');
  const r = stage.getBoundingClientRect();
  el.textContent = text;
  el.style.left = `${x - r.left}px`;
  el.style.top = `${y - r.top}px`;
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth; // restart the pop animation
  el.style.animation = '';
  setTimeout(() => { el.hidden = true; }, 880);
}

let lastHudSig = '';
export function updateHUD(g, progress) {
  // Called every animation frame; only touch the DOM when something changed.
  const sig = [g.level.id, g.daily, leftCount(g), displaySeconds(g), g.score,
    g.combo, g.mistakes, g.hintsLeft, g.mode, g.over].join('|');
  if (sig === lastHudSig) return;
  lastHudSig = sig;
  $('levelName').textContent =
    `Level ${g.level.id} · ${g.level.title}${g.daily ? ' · 📅 Daily' : ''}`;
  const left = leftCount(g);
  $('leftNum').textContent = left;
  $('leftDots').innerHTML = Array.from({ length: DIFFS_PER_LEVEL }, (_, i) =>
    `<i class="${i < left ? '' : 'off'}"></i>`).join('');
  $('timeVal').textContent = fmtTime(displaySeconds(g));
  $('timeChip').classList.toggle('danger', g.mode === 'timed' && g.timeLeft <= 15 && !g.over);
  $('scoreVal').textContent = g.score.toLocaleString('en-US');
  $('comboVal').textContent = `×${g.combo}`;
  $('comboChip').classList.toggle('hot', g.combo >= 3);
  $('missVal').textContent = g.mistakes;
  $('hintNum').textContent = g.hintsLeft;
  $('btnMode').textContent = g.mode === 'timed' ? '⏱ Timed' : '🌙 Relax';
  const best = progress.best[g.level.id];
  $('bestLine').textContent = best ? `Best on this scene: ${best.toLocaleString('en-US')}` : 'Best score: —';
}

export function setToggle(id, on) { $(id).classList.toggle('on', !!on); }

export function buildMap(progress, currentIdx, onPick) {
  const grid = $('mapGrid');
  grid.innerHTML = '';
  LEVELS.forEach((lv, i) => {
    const locked = lv.id > progress.unlocked;
    const stars = progress.stars[lv.id] || 0;
    const card = document.createElement('button');
    card.className = `map-card${i === currentIdx ? ' current' : ''}${locked ? ' locked' : ''}`;
    card.disabled = locked;
    card.innerHTML = `
      <canvas width="460" height="390"></canvas>
      <div class="mc-title">${locked ? '🔒 ' : ''}${lv.id}. ${lv.title}</div>
      <div class="mc-sub">${lv.sub}</div>
      <div class="mc-meta">
        <span class="mc-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
        <span class="mc-best">${progress.best[lv.id] ? progress.best[lv.id].toLocaleString('en-US') : '7 to find'}</span>
      </div>`;
    grid.appendChild(card);
    drawThumb(card.querySelector('canvas'), lv);
    if (!locked) card.addEventListener('click', () => onPick(i));
  });
}

export function showWin(g, progress) {
  const stars = starRating(g);
  $('winStars').innerHTML = [1, 2, 3].map(i =>
    `<span class="${i <= stars ? '' : 'dim'}">★</span>`).join('');
  $('winTitle').textContent = g.won ? '🎉 Scene Complete!' : '⏰ Time Up!';
  $('winSub').textContent = g.won
    ? `All 7 differences found in “${g.level.title}”.`
    : `${leftCount(g)} difference${leftCount(g) === 1 ? '' : 's'} still hiding in “${g.level.title}”.`;
  $('winScore').textContent = g.score.toLocaleString('en-US');
  $('winTime').textContent = fmtTime(g.elapsed);
  $('winMiss').textContent = g.mistakes;
  $('winBest').textContent = (progress.best[g.level.id] || g.score).toLocaleString('en-US');
  $('btnNext').textContent = g.levelIdx >= LEVELS.length - 1 ? '↻ Play Again (Level 1)' : 'Next Level ▶';
  $('winOverlay').hidden = false;
}

export function hideOverlays() {
  ['mapOverlay', 'winOverlay', 'pauseOverlay'].forEach(id => { $(id).hidden = true; });
}
