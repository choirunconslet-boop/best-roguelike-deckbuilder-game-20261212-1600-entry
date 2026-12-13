// Tiny WebAudio synth: card snaps, hits, coins and a low tide drone.
// No audio files, nothing loads. Starts on first user gesture.

let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  const c = ensure();
  if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start(); o.stop(c.currentTime + dur);
}

export const sfx = {
  play: () => tone(620, 0.09, 'triangle', 0.1, 240),
  hit: () => { tone(150, 0.16, 'square', 0.1, -80); tone(90, 0.2, 'sine', 0.14, -40); },
  block: () => tone(320, 0.12, 'triangle', 0.1, -60),
  hurt: () => tone(210, 0.22, 'sawtooth', 0.09, -120),
  coin: () => { tone(990, 0.08, 'square', 0.06); setTimeout(() => tone(1320, 0.12, 'square', 0.06), 70); },
  draw: () => tone(480, 0.06, 'sine', 0.05, 160),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.11), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.11), i * 170)),
  turn: () => tone(440, 0.08, 'sine', 0.06, -80),
};
