// audio.js — tiny WebAudio synth: no audio files, everything is generated.
// A soft pentatonic "found" chime that climbs with the combo, a low buzz
// for mistakes, and a little festival arpeggio on the win screen.

let ctx = null;
let enabled = true;

export function setSound(on) { enabled = !!on; }
export function soundOn() { return enabled; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.16, type = 'sine', gain = 0.16, delay = 0, slideTo = null) {
  if (!enabled) return;
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  found(combo = 1) {
    const base = PENTA[Math.min(combo, PENTA.length - 1)];
    tone(base, 0.22, 'sine', 0.18);
    tone(base * 1.5, 0.28, 'sine', 0.13, 0.07);
    tone(base * 2, 0.34, 'triangle', 0.09, 0.14);
  },
  wrong() { tone(180, 0.24, 'sawtooth', 0.07, 0, 110); },
  hint() { tone(1174.7, 0.3, 'sine', 0.12, 0, 1568); tone(1568, 0.36, 'sine', 0.09, 0.12); },
  tick() { tone(1046.5, 0.06, 'square', 0.045); },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone(f, 0.34, 'triangle', 0.15, i * 0.13));
    tone(261.63, 0.9, 'sine', 0.1, 0.1);
  },
  lose() { [392, 329.63, 261.63].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, i * 0.18)); },
};
