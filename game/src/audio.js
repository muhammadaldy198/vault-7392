// Synthesised rink sounds: rumble, granite click, bell, cheer.
let ctx = null;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export function playClick() { tone(1900, 0.07, "triangle", 0.16); tone(760, 0.1, "sine", 0.1); }
export function playRelease() { tone(180, 0.35, "sawtooth", 0.035); }
export function playSweep() { tone(520, 0.12, "sine", 0.025); }
export function playBell() { tone(1180, 0.7, "sine", 0.14); tone(1770, 0.5, "sine", 0.07); }
export function playCheer() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.09), i * 130)); }
