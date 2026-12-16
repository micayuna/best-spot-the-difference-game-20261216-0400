// game.js — pure game state & rules. No DOM, no drawing: render.js paints
// this state, hud.js mirrors it, main.js wires input to it.

import { LEVELS, DIFFS_PER_LEVEL, TIMED_SECONDS, HINTS_PER_LEVEL } from './scenes.js';

const SAVE_KEY = 'lentera-naga-v1';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { unlocked: 1, best: {}, stars: {}, sound: true, ...JSON.parse(raw) };
  } catch { /* private mode etc. — play without saving */ }
  return { unlocked: 1, best: {}, stars: {}, sound: true };
}

export function saveProgress(p) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

export function dailyLevelIndex(date = new Date()) {
  // Deterministic seed from the calendar date: same challenge all day.
  const seed = date.getFullYear() * 372 + (date.getMonth() + 1) * 31 + date.getDate();
  let h = seed;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return Math.abs(h ^ (h >>> 16)) % LEVELS.length;
}

export function createGame(levelIdx, { mode = 'timed', daily = false } = {}) {
  return {
    levelIdx,
    level: LEVELS[levelIdx],
    mode,                       // 'timed' | 'relax'
    daily,
    found: new Set(),
    score: 0,
    combo: 1,                   // ×1 … ×4
    comboStreak: 0,
    lastFindAt: 0,              // seconds, for combo window
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    hintIdx: null,
    hintUntil: 0,
    elapsed: 0,                 // seconds played (relax counts up)
    timeLeft: TIMED_SECONDS,    // timed counts down
    paused: false,
    over: false,
    won: false,
    missMark: null,             // {x,y,side,age}
  };
}

export const leftCount = g => DIFFS_PER_LEVEL - g.found.size;
export const displaySeconds = g => g.mode === 'timed' ? Math.max(0, Math.ceil(g.timeLeft)) : Math.floor(g.elapsed);

export function fmtTime(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Advance clocks. Returns 'timeout' when a timed run expires. */
export function tick(g, dt) {
  if (g.paused || g.over) return null;
  g.elapsed += dt;
  if (g.hintIdx != null && g.elapsed > g.hintUntil) g.hintIdx = null;
  if (g.missMark) {
    g.missMark.age += dt * 1.6;
    if (g.missMark.age >= 1) g.missMark = null;
  }
  // Combo decays if the player stalls >14s between finds.
  if (g.combo > 1 && g.elapsed - g.lastFindAt > 14) { g.combo = 1; g.comboStreak = 0; }
  if (g.mode === 'timed') {
    g.timeLeft -= dt;
    if (g.timeLeft <= 0) { g.timeLeft = 0; g.over = true; g.won = false; return 'timeout'; }
  }
  return null;
}

/**
 * Register a click at normalised (x,y) on either panel.
 * Returns {type:'found', idx, gained, combo} | {type:'already'} | {type:'miss'}.
 * Hit tolerance: generous radius (diff radius ×1.35), aspect-corrected.
 */
export function clickAt(g, x, y, side, aspect = 920 / 780) {
  if (g.paused || g.over) return { type: 'ignored' };
  let best = -1, bestDist = Infinity;
  g.level.diffs.forEach((d, i) => {
    const dx = (x - d.x) * aspect, dy = y - d.y;
    const dist = Math.hypot(dx, dy);
    if (dist < d.r * 1.4 && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best === -1) {
    g.mistakes += 1;
    g.score = Math.max(0, g.score - 40);
    g.combo = 1; g.comboStreak = 0;
    if (g.mode === 'timed') g.timeLeft = Math.max(0, g.timeLeft - 5); // −5s sting
    g.missMark = { x, y, side, age: 0 };
    return { type: 'miss' };
  }
  if (g.found.has(best)) return { type: 'already', idx: best };
  g.found.add(best);
  if (g.hintIdx === best) g.hintIdx = null;
  const fast = g.elapsed - g.lastFindAt <= 14;
  g.comboStreak = fast ? g.comboStreak + 1 : 1;
  g.combo = Math.min(4, g.comboStreak); // ×1 → ×2 → ×3 → ×4 on a hot streak
  g.lastFindAt = g.elapsed;
  const gained = 100 * g.combo + (g.mode === 'timed' ? 25 : 0);
  g.score += gained;
  if (g.found.size >= DIFFS_PER_LEVEL) {
    g.over = true; g.won = true;
    if (g.mode === 'timed') g.score += Math.ceil(g.timeLeft) * 5; // time bonus
  }
  return { type: 'found', idx: best, gained, combo: g.combo };
}

/** Spend a hint: pulses the first unfound difference for 3.5s. */
export function useHint(g) {
  if (g.paused || g.over || g.hintsLeft <= 0) return null;
  const idx = g.level.diffs.findIndex((_, i) => !g.found.has(i));
  if (idx === -1) return null;
  g.hintsLeft -= 1;
  g.hintIdx = idx;
  g.hintUntil = g.elapsed + 3.5;
  g.score = Math.max(0, g.score - 30);
  return idx;
}

/** ★★★ clean & fast · ★★ solid · ★ finished. */
export function starRating(g) {
  if (!g.won) return 0;
  let stars = 1;
  if (g.mistakes <= 3) stars += 1;
  const fastEnough = g.mode === 'timed' ? g.timeLeft >= 35 : g.elapsed <= 150;
  if (g.mistakes <= 1 && fastEnough) stars += 1;
  return Math.min(3, stars);
}

/** Persist best score / stars / unlock after a win. Returns progress. */
export function recordWin(progress, g) {
  const id = g.level.id;
  progress.best[id] = Math.max(progress.best[id] || 0, g.score);
  progress.stars[id] = Math.max(progress.stars[id] || 0, starRating(g));
  progress.unlocked = Math.max(progress.unlocked, Math.min(LEVELS.length, id + 1));
  saveProgress(progress);
  return progress;
}
