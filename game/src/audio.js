// audio.js — tiny procedural WebAudio sounds: no audio files, works offline.
// A happy two-note chime per find (rising with the combo), a low buzz for a wrong
// tap, a sparkle for hints and a little fanfare for finishing a scene.
let audioContext = null;
let muted = false;

function ensureContext() {
  if (!audioContext) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioContext = new AC();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}
function tone(freq, startOffset, duration, type = 'sine', volume = 0.16) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime + startOffset;
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + duration + 0.02);
}
export function playFindChime(combo) {
  const base = 660 + Math.min(combo, 8) * 55;
  tone(base, 0, 0.16, 'sine', 0.18);
  tone(base * 1.5, 0.09, 0.22, 'sine', 0.16);
}
export function playWrongBuzz() { tone(150, 0, 0.24, 'sawtooth', 0.1); tone(118, 0.05, 0.24, 'sawtooth', 0.08); }
export function playHintSparkle() { [880, 1174, 1568].forEach((f, i) => tone(f, i * 0.07, 0.18, 'triangle', 0.13)); }
export function playWinFanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.17)); }
export function playClick() { tone(440, 0, 0.07, 'triangle', 0.08); }
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
