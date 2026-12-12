// Synthesised sound: no audio files, just small WebAudio chimes and thuds.
let ctx = null;
export let soundOn = true;
export function toggleSound() { soundOn = !soundOn; return soundOn; }

function tone(freq, start, dur, type, gain) {
  if (!soundOn) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}
export const sfx = {
  step() { tone(180 + Math.random() * 40, 0, 0.05, "triangle", 0.015); },
  bump() { tone(90, 0, 0.09, "square", 0.03); },
  shard() { tone(1320, 0, 0.12, "sine", 0.05); tone(1760, 0.06, 0.14, "sine", 0.04); },
  key() { [660, 880, 1320].forEach((f, i) => tone(f, i * 0.09, 0.22, "triangle", 0.07)); },
  gate() { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.4, "triangle", 0.08)); },
  wraith() { tone(220, 0, 0.35, "sawtooth", 0.05); tone(147, 0.08, 0.4, "sawtooth", 0.05); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.5, "triangle", 0.08)); },
};
