// game.js — Sunrise Safari game state and play: two panels, click-to-mark with
// animated green rings, wrong-tap penalties, combo scoring, hints, a zoom lens,
// timed/relax modes, a 12-scene level map with stars, and a daily challenge.
import { SCENES, PANEL_W, PANEL_H, freshDifferences } from './scenes.js';
import { drawScene } from './render.js';
import { buildHud, formatTime } from './hud.js';
import * as sfx from './audio.js';

const PANEL_X = [12, 648];
const PANEL_Y = 12;
const SAVE_KEY = 'sunrise-safari-save-v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 1, stars: {}, best: 0, ...JSON.parse(raw) };
  } catch { /* private mode: play without saving */ }
  return { unlocked: 1, stars: {}, best: 0 };
}

export class SafariGame {
  constructor(canvas, hudRoot, overlay, statusEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.overlay = overlay;
    this.statusEl = statusEl;
    this.save = loadSave();
    this.mode = 'timed';
    this.daily = false;
    this.zoomOn = false;
    this.mouse = { x: 0, y: 0, panel: -1 };
    this.floaters = [];
    this.wrongMarks = [];
    this.panelCanvases = [document.createElement('canvas'), document.createElement('canvas')];
    this.panelCanvases.forEach((c) => { c.width = PANEL_W; c.height = PANEL_H; });
    this.hud = buildHud(hudRoot, {
      onHint: () => this.useHint(),
      onZoom: () => this.toggleZoom(),
      onMode: () => this.toggleMode(),
      onDaily: () => this.startDailyChallenge(),
      onMap: () => this.showLevelMap(),
      onPause: () => this.togglePause(),
      onRestart: () => this.startLevel(this.levelIndex, { daily: this.daily }),
      onMute: () => { sfx.toggleMute(); this.refreshHud(); },
    });
    canvas.addEventListener('pointermove', (e) => this.trackMouse(e));
    canvas.addEventListener('pointerdown', (e) => this.handlePanelClick(e));
    this.lastFrame = performance.now();
    this.startLevel(0);
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---------- level setup ----------
  startLevel(levelIndex, { daily = false, seed = 0 } = {}) {
    this.levelIndex = Math.max(0, Math.min(SCENES.length - 1, levelIndex));
    this.scene = SCENES[this.levelIndex];
    this.daily = daily;
    this.differences = freshDifferences(this.scene, seed);
    this.found = 0;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.mistakes = 0;
    this.hintsLeft = 3;
    this.hintsUsed = 0;
    this.timeLeft = this.scene.time;
    this.elapsed = 0;
    this.lastFindAt = -99;
    this.paused = false;
    this.over = false;
    this.won = false;
    this.hintTarget = null;
    this.hintUntil = 0;
    this.shakeUntil = 0;
    this.floaters = [];
    this.wrongMarks = [];
    this.hideOverlay();
    this.renderPanels();
    this.announce(`${this.scene.name}: find ${this.differences.length} differences.`);
    this.refreshHud();
  }
  startDailyChallenge() {
    const now = new Date();
    const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    this.mode = 'timed';
    this.startLevel(seed % SCENES.length, { daily: true, seed });
    sfx.playClick();
  }
  renderPanels() {
    drawScene(this.panelCanvases[0].getContext('2d'), this.scene, null);
    const mods = new Map(this.differences.map((d) => [d.target, d.kind]));
    drawScene(this.panelCanvases[1].getContext('2d'), this.scene, mods);
  }
  get left() { return this.differences.length - this.found; }

  // ---------- input ----------
  canvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (event.clientY - rect.top) * (this.canvas.height / rect.height),
    };
  }
  panelAt(point) {
    for (let p = 0; p < 2; p++) {
      const x = point.x - PANEL_X[p]; const y = point.y - PANEL_Y;
      if (x >= 0 && x < PANEL_W && y >= 0 && y < PANEL_H) return { panel: p, x, y };
    }
    return { panel: -1, x: 0, y: 0 };
  }
  trackMouse(event) {
    const point = this.canvasPoint(event);
    const hit = this.panelAt(point);
    this.mouse = { ...point, panel: hit.panel, px: hit.x, py: hit.y };
  }
  handlePanelClick(event) {
    if (this.paused || this.over) return;
    const hit = this.panelAt(this.canvasPoint(event));
    if (hit.panel < 0) return;
    this.tapDifference(hit.panel, hit.x, hit.y);
  }
  // One tap on a panel: mark a difference, or pay the wrong-tap penalty.
  tapDifference(panel, x, y) {
    let nearest = null; let nearestDist = Infinity;
    for (const diff of this.differences) {
      const dist = Math.hypot(diff.x - x, diff.y - y);
      if (dist < nearestDist) { nearestDist = dist; nearest = diff; }
    }
    if (nearest && nearestDist <= nearest.r + 10) {
      if (nearest.found) return 'already';
      this.markFound(nearest, panel);
      return 'found';
    }
    this.penaliseWrongTap(panel, x, y);
    return 'wrong';
  }
  markFound(diff, panel) {
    diff.found = true;
    diff.foundAt = this.elapsed;
    this.found++;
    this.combo = (this.elapsed - this.lastFindAt <= 7) ? this.combo + 1 : 1;
    this.lastFindAt = this.elapsed;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const points = 100 + (this.combo - 1) * 50;
    this.score += points;
    if (this.hintTarget === diff) this.hintTarget = null;
    this.floaters.push({ x: PANEL_X[panel] + diff.x, y: PANEL_Y + diff.y - diff.r - 6,
      text: `+${points}`, born: this.elapsed, color: '#00e676' });
    this.floaters.push({ x: PANEL_X[panel] + diff.x, y: PANEL_Y + diff.y + diff.r + 22,
      text: diff.label, born: this.elapsed, color: '#ffffff', small: true });
    sfx.playFindChime(this.combo);
    this.announce(`${diff.label} ${this.left} left.`);
    if (this.left === 0) this.winLevel();
    this.refreshHud();
  }
  penaliseWrongTap(panel, x, y) {
    this.mistakes++;
    this.combo = 0;
    this.score = Math.max(0, this.score - 50);
    if (this.mode === 'timed') this.timeLeft = Math.max(0, this.timeLeft - 5);
    this.shakeUntil = this.elapsed + 0.35;
    this.wrongMarks.push({ panel, x, y, born: this.elapsed });
    this.floaters.push({ x: PANEL_X[panel] + x, y: PANEL_Y + y - 24,
      text: this.mode === 'timed' ? '✗ −5s' : '✗ −50', born: this.elapsed, color: '#ff5252' });
    sfx.playWrongBuzz();
    this.announce(`Not a difference. ${this.left} still to find.`);
    if (this.mode === 'timed' && this.timeLeft <= 0) this.loseLevel();
    this.refreshHud();
  }
  useHint() {
    if (this.paused || this.over || this.hintsLeft <= 0) return false;
    const remaining = this.differences.filter((d) => !d.found);
    if (!remaining.length) return false;
    this.hintsLeft--;
    this.hintsUsed++;
    this.score = Math.max(0, this.score - 75);
    this.hintTarget = remaining[Math.floor(Math.random() * remaining.length)];
    this.hintUntil = this.elapsed + 2.6;
    sfx.playHintSparkle();
    this.announce('Hint: watch the pulsing ring.');
    this.refreshHud();
    return true;
  }
  toggleZoom() { this.zoomOn = !this.zoomOn; sfx.playClick(); this.refreshHud(); return this.zoomOn; }
  toggleMode() {
    this.mode = this.mode === 'timed' ? 'relax' : 'timed';
    this.startLevel(this.levelIndex, { daily: this.daily });
    sfx.playClick();
  }
  togglePause() {
    if (this.over) return;
    this.paused = !this.paused;
    if (this.paused) this.showPause(); else this.hideOverlay();
    this.refreshHud();
  }
  handleKey(key) {
    const k = key.toLowerCase();
    if (k === 'h') this.useHint();
    else if (k === 'z') this.toggleZoom();
    else if (k === 'p' || k === 'escape') this.togglePause();
    else if (k === 'r') this.startLevel(this.levelIndex, { daily: this.daily });
    else if (k === 'm') this.showLevelMap();
    else if (/^[1-9]$/.test(k)) {
      const idx = Number(k) - 1;
      if (idx < this.save.unlocked) this.startLevel(idx);
    }
  }

  // ---------- win / lose / overlays ----------
  starsEarned() {
    if (this.mistakes <= 1 && this.hintsUsed === 0) return 3;
    if (this.mistakes <= 4 && this.hintsUsed <= 1) return 2;
    return 1;
  }
  winLevel() {
    this.over = true; this.won = true;
    const timeBonus = this.mode === 'timed' ? Math.round(this.timeLeft) * 10 : 0;
    this.score += timeBonus;
    const stars = this.starsEarned();
    const prev = this.save.stars[this.scene.id] || 0;
    this.save.stars[this.scene.id] = Math.max(prev, stars);
    this.save.unlocked = Math.max(this.save.unlocked, Math.min(SCENES.length, this.levelIndex + 2));
    this.save.best = Math.max(this.save.best, this.score);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch { /* ignore */ }
    sfx.playWinFanfare();
    const isLast = this.levelIndex >= SCENES.length - 1;
    this.showOverlay(`
      <h1>★ ${this.scene.name} complete!</h1>
      <div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <h2>Score ${this.score}${timeBonus ? ` (incl. +${timeBonus} time bonus)` : ''} · Best combo ×${this.bestCombo}
        · Mistakes ${this.mistakes} · Time ${formatTime(this.elapsed)}</h2>
      <div class="row">
        ${isLast ? '' : '<button class="big" data-act="next">▶ Next scene</button>'}
        <button class="big" data-act="replay">↻ Replay</button>
        <button class="big" data-act="map">★ Level map</button>
      </div>`);
    this.refreshHud();
  }
  loseLevel() {
    this.over = true; this.won = false;
    sfx.playWrongBuzz();
    this.showOverlay(`
      <h1>◷ Time's up!</h1>
      <h2>${this.scene.name}: you found ${this.found} of ${this.differences.length} differences · Score ${this.score}</h2>
      <div class="row">
        <button class="big" data-act="replay">↻ Try again</button>
        <button class="big" data-act="relax">🌿 Relax mode</button>
        <button class="big" data-act="map">★ Level map</button>
      </div>`);
    this.refreshHud();
  }
  showPause() {
    this.showOverlay(`
      <h1>❚❚ Paused</h1>
      <h2>${this.scene.name} · ${this.left} differences left · Score ${this.score}</h2>
      <div class="row">
        <button class="big" data-act="resume">▶ Resume</button>
        <button class="big" data-act="replay">↻ Restart</button>
        <button class="big" data-act="map">★ Level map</button>
      </div>
      <h2>Keys: H hint · Z zoom lens · P pause · R restart · M map · 1–9 jump to level</h2>`);
  }
  showLevelMap() {
    this.paused = true;
    const cards = SCENES.map((scene, i) => {
      const locked = i >= this.save.unlocked;
      const stars = this.save.stars[scene.id] || 0;
      return `<button class="levelCard${locked ? ' locked' : ''}" data-level="${i}" ${locked ? 'disabled' : ''}>
        <canvas width="372" height="236" data-thumb="${i}"></canvas>
        <b>${i + 1}. ${scene.name}</b>
        <span>${locked ? '🔒 Locked' : `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} · ${scene.diffCount} differences`}</span>
      </button>`;
    }).join('');
    this.showOverlay(`
      <h1>★ Sunrise Safari — 12 scenes</h1>
      <div id="levelGrid">${cards}</div>
      <div class="row">
        <button class="big" data-act="resume">▶ Back to game</button>
        <button class="big" data-act="daily">📅 Daily challenge</button>
        <button class="big" data-act="mode">${this.mode === 'timed' ? '⏱ Timed mode' : '🌿 Relax mode'}</button>
      </div>`);
    this.overlay.querySelectorAll('canvas[data-thumb]').forEach((thumb) => {
      const scene = SCENES[Number(thumb.dataset.thumb)];
      const tctx = thumb.getContext('2d');
      tctx.scale(thumb.width / PANEL_W, thumb.height / PANEL_H);
      drawScene(tctx, scene, null);
    });
    this.overlay.querySelectorAll('button[data-level]').forEach((card) => {
      card.addEventListener('click', () => { this.paused = false; this.startLevel(Number(card.dataset.level)); });
    });
    this.refreshHud();
  }
  showOverlay(html) {
    this.overlay.innerHTML = html;
    this.overlay.hidden = false;
    this.overlay.querySelectorAll('button[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'next') this.startLevel(this.levelIndex + 1);
        else if (act === 'replay') this.startLevel(this.levelIndex, { daily: this.daily });
        else if (act === 'map') this.showLevelMap();
        else if (act === 'resume') { this.paused = false; this.hideOverlay(); this.refreshHud(); }
        else if (act === 'relax') { this.mode = 'relax'; this.startLevel(this.levelIndex); }
        else if (act === 'daily') this.startDailyChallenge();
        else if (act === 'mode') { this.mode = this.mode === 'timed' ? 'relax' : 'timed'; this.showLevelMap(); }
      });
    });
  }
  hideOverlay() { this.overlay.hidden = true; this.overlay.innerHTML = ''; }
  announce(text) { this.statusEl.textContent = text; }
  refreshHud() {
    this.hud.update({
      left: this.left, found: this.found, total: this.differences.length,
      timeLeft: this.timeLeft, score: this.score, combo: this.combo,
      levelIndex: this.levelIndex, sceneName: this.scene.name,
      hintsLeft: this.hintsLeft, zoomOn: this.zoomOn, mode: this.mode,
      paused: this.paused, over: this.over, daily: this.daily, muted: sfx.isMuted(),
    });
  }

  // ---------- frame loop & drawing ----------
  frame(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if (!this.paused && !this.over && !this.frozen) {
      this.elapsed += dt;
      if (this.mode === 'timed') {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) { this.timeLeft = 0; this.loseLevel(); }
      }
      this.refreshHud();
    }
    this.draw();
    requestAnimationFrame((t) => this.frame(t));
  }
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const shake = this.elapsed < this.shakeUntil
      ? Math.sin(this.elapsed * 90) * 5 * (this.shakeUntil - this.elapsed) : 0;
    for (let p = 0; p < 2; p++) {
      const x = PANEL_X[p] + shake;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x, PANEL_Y, PANEL_W, PANEL_H, 18); ctx.clip();
      ctx.drawImage(this.panelCanvases[p], x, PANEL_Y);
      ctx.restore();
      ctx.beginPath(); ctx.roundRect(x, PANEL_Y, PANEL_W, PANEL_H, 18);
      ctx.strokeStyle = p === 0 ? '#ffe082' : '#69f0ae'; ctx.lineWidth = 5; ctx.stroke();
      // Panel label tab.
      const tabW = p === 0 ? 118 : 132;
      ctx.beginPath(); ctx.roundRect(x + (PANEL_W - tabW) / 2, PANEL_Y + 10, tabW, 30, 15);
      ctx.fillStyle = 'rgba(6,40,28,.78)'; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '800 16px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p === 0 ? 'ORIGINAL' : 'CHANGED ★', x + PANEL_W / 2, PANEL_Y + 26);
      this.drawMarkers(ctx, p, x);
    }
    if (this.hintTarget && this.elapsed < this.hintUntil) this.drawHintRing(ctx);
    this.drawWrongMarks(ctx);
    if (this.zoomOn && this.mouse.panel >= 0 && !this.paused) this.drawZoomLens(ctx);
    this.drawFloaters(ctx);
  }
  drawMarkers(ctx, panel, panelX) {
    for (const diff of this.differences) {
      if (!diff.found) continue;
      const age = this.elapsed - (diff.foundAt ?? 0);
      const pop = age < 0.35 ? 1 + Math.sin((age / 0.35) * Math.PI) * 0.35 : 1;
      const x = panelX + diff.x; const y = PANEL_Y + diff.y;
      ctx.beginPath(); ctx.arc(x, y, diff.r * pop, 0, Math.PI * 2);
      ctx.strokeStyle = '#00e676'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, diff.r * pop + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x + diff.r * 0.72, y - diff.r * 0.72, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#00c853'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + diff.r * 0.72 - 6, y - diff.r * 0.72);
      ctx.lineTo(x + diff.r * 0.72 - 1.5, y - diff.r * 0.72 + 5);
      ctx.lineTo(x + diff.r * 0.72 + 7, y - diff.r * 0.72 - 5);
      ctx.stroke();
    }
  }
  drawHintRing(ctx) {
    const diff = this.hintTarget;
    const pulse = 1 + Math.sin(this.elapsed * 9) * 0.16;
    for (let p = 0; p < 2; p++) {
      const x = PANEL_X[p] + diff.x; const y = PANEL_Y + diff.y;
      ctx.beginPath(); ctx.arc(x, y, (diff.r + 12) * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffee58'; ctx.lineWidth = 6; ctx.setLineDash([14, 9]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '26px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('💡', x, y - diff.r - 22);
    }
  }
  drawWrongMarks(ctx) {
    this.wrongMarks = this.wrongMarks.filter((m) => this.elapsed - m.born < 0.8);
    for (const mark of this.wrongMarks) {
      const x = PANEL_X[mark.panel] + mark.x; const y = PANEL_Y + mark.y;
      ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 15, y - 15); ctx.lineTo(x + 15, y + 15);
      ctx.moveTo(x + 15, y - 15); ctx.lineTo(x - 15, y + 15);
      ctx.stroke();
    }
  }
  drawZoomLens(ctx) {
    const { x, y, panel, px, py } = this.mouse;
    const radius = 98; const zoom = 1.9;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.drawImage(this.panelCanvases[panel],
      px - radius / zoom, py - radius / zoom, (radius * 2) / zoom, (radius * 2) / zoom,
      x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + radius * 0.72, y + radius * 0.72);
    ctx.lineTo(x + radius * 1.18, y + radius * 1.18);
    ctx.stroke();
    ctx.fillStyle = '#4e2c00'; ctx.font = '800 15px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    ctx.beginPath(); ctx.roundRect(x - 42, y - radius - 30, 84, 24, 12);
    ctx.fillStyle = '#ffb300'; ctx.fill();
    ctx.fillStyle = '#4e2c00'; ctx.fillText('ZOOM ×2', x, y - radius - 17);
  }
  drawFloaters(ctx) {
    this.floaters = this.floaters.filter((f) => this.elapsed - f.born < 1.7);
    for (const floater of this.floaters) {
      const age = this.elapsed - floater.born;
      ctx.globalAlpha = Math.max(0, 1 - age / 1.7);
      ctx.font = floater.small ? '800 17px "Trebuchet MS", sans-serif' : '900 30px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const y = floater.y - age * 34;
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(6,40,28,.85)';
      ctx.strokeText(floater.text, floater.x, y);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, y);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- deterministic screenshot states (?shot=...) ----------
  applyShotPreset(name) {
    this.frozen = true;
    const mark = (targets) => {
      for (const diff of this.differences) {
        if (targets.includes(diff.target)) { diff.found = true; diff.foundAt = -10; this.found++; }
      }
    };
    if (name === 'cover') {
      this.startLevel(0);
      mark(['sun', 'pattern', 'companion']);
      this.score = 1250; this.combo = 3; this.bestCombo = 3;
      this.timeLeft = 107; this.elapsed = 43;
    } else if (name === 'play') {
      this.startLevel(5);
      mark(['flowers', 'eye']);
      this.score = 860; this.combo = 2; this.bestCombo = 2;
      this.timeLeft = 96; this.elapsed = 54;
    } else if (name === 'zoom') {
      this.startLevel(2);
      mark(['treeFruit']);
      this.score = 640; this.combo = 2; this.hintsLeft = 2; this.hintsUsed = 1;
      this.timeLeft = 118; this.elapsed = 27;
      this.hintTarget = this.differences.find((d) => d.target === 'signpost' && !d.found)
        || this.differences.find((d) => !d.found);
      this.hintUntil = this.elapsed + 99;
      this.zoomOn = true;
      this.mouse = { x: PANEL_X[1] + 348, y: PANEL_Y + 118, panel: 1, px: 348, py: 118 };
    } else if (name === 'map') {
      this.save.unlocked = SCENES.length;
      SCENES.forEach((scene, i) => { this.save.stars[scene.id] = [3, 3, 2, 3, 2, 1][i] || 0; });
      this.startLevel(0);
      this.showLevelMap();
    }
    this.frozen = true;
    this.refreshHud();
    this.draw();
  }
  // Test/inspection surface: current state plus panel geometry.
  snapshot() {
    return {
      levelIndex: this.levelIndex, scene: this.scene.name, mode: this.mode, daily: this.daily,
      found: this.found, left: this.left, total: this.differences.length,
      score: this.score, combo: this.combo, mistakes: this.mistakes,
      hintsLeft: this.hintsLeft, timeLeft: Math.round(this.timeLeft),
      paused: this.paused, over: this.over, won: this.won, zoomOn: this.zoomOn,
      unlocked: this.save.unlocked, stars: { ...this.save.stars },
      differences: this.differences.map((d) => ({ target: d.target, x: d.x, y: d.y, r: d.r, found: d.found })),
      panelX: PANEL_X, panelY: PANEL_Y, panelW: PANEL_W, panelH: PANEL_H,
    };
  }
}
