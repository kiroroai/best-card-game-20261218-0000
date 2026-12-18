// audio.js: every sound is synthesized with WebAudio, no audio files.
// Paper snap for a played card, a wooden knock for the Ferryman, a small
// pentatonic chime when a combo lights lanterns, and a river bell at the end.

let context = null;
let enabled = true;
let unlocked = false;

// Browsers refuse an AudioContext before a user gesture, and the title and
// screenshot states play end sounds on load. Stay silent until the first
// click or key press instead of logging autoplay warnings.
if (typeof window !== "undefined") {
  const unlock = () => { unlocked = true; };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

function ensureContext() {
  if (!unlocked) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, start, length, type = "sine", gainPeak = 0.16) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainPeak, ctx.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.05);
}

function noiseBurst(start, length, filterFreq) {
  const ctx = ensureContext();
  if (!ctx || !enabled) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = 0.22;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + start);
}

export const sounds = {
  deal() { noiseBurst(0, 0.08, 2400); noiseBurst(0.07, 0.08, 2000); },
  playCard() { noiseBurst(0, 0.09, 3200); tone(520, 0.02, 0.12, "triangle", 0.08); },
  ferryCard() { tone(180, 0, 0.16, "square", 0.05); noiseBurst(0, 0.07, 1200); },
  swap() { noiseBurst(0, 0.12, 1800); tone(392, 0.05, 0.14, "triangle", 0.08); },
  trickWon() { tone(659, 0, 0.22, "sine", 0.14); tone(880, 0.09, 0.3, "sine", 0.14); },
  trickLost() { tone(330, 0, 0.24, "sine", 0.1); tone(262, 0.1, 0.32, "sine", 0.1); },
  combo() {
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.08, 0.34, "sine", 0.15));
  },
  gust() { noiseBurst(0, 0.4, 900); tone(1175, 0.12, 0.3, "sine", 0.1); },
  power() { tone(784, 0, 0.2, "triangle", 0.12); tone(1047, 0.07, 0.26, "sine", 0.12); },
  surge() {
    [392, 523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.07, 0.4, "triangle", 0.13));
    noiseBurst(0, 0.3, 1600);
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((freq, i) => tone(freq, i * 0.13, 0.5, "triangle", 0.16));
  },
  lose() {
    [392, 330, 262, 196].forEach((freq, i) => tone(freq, i * 0.16, 0.5, "triangle", 0.12));
  },
};
