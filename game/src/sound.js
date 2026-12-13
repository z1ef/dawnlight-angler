// Tiny WebAudio synth: cast whoosh, bobber plip, bite splash, reel clicks,
// the catch chime, and a soft dawn birdsong loop. No audio files, no network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gain, filterFreq) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  cast: () => noiseBurst(0.35, 0.10, 1600),
  plip: () => tone(520, 0.12, 'sine', 0.12, 180),
  nibble: () => tone(700, 0.06, 'sine', 0.05, 500),
  bite: () => { noiseBurst(0.25, 0.22, 2200); tone(880, 0.14, 'triangle', 0.14, 1320); },
  hook: () => tone(300, 0.1, 'square', 0.06, 520),
  reelClick: () => tone(1200, 0.03, 'square', 0.03),
  strain: () => tone(160, 0.2, 'sawtooth', 0.05, 110),
  snap: () => { noiseBurst(0.15, 0.25, 3000); tone(900, 0.25, 'sawtooth', 0.08, 120); },
  escape: () => tone(500, 0.3, 'sine', 0.1, 160),
  catchChime: () => { tone(660, 0.16, 'triangle', 0.14); setTimeout(() => tone(880, 0.2, 'triangle', 0.14), 90); setTimeout(() => tone(1320, 0.3, 'triangle', 0.12), 190); },
  coin: () => tone(1560, 0.09, 'square', 0.05, 2090),
  buy: () => { tone(740, 0.1, 'triangle', 0.12); setTimeout(() => tone(1100, 0.16, 'triangle', 0.12), 70); },
  denied: () => tone(200, 0.18, 'square', 0.07, 140),
  quest: () => { tone(587, 0.14, 'triangle', 0.13); setTimeout(() => tone(880, 0.22, 'triangle', 0.13), 110); },
};
