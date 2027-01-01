// Small synthesized UI sounds (no audio files needed). Respects the sound setting.
let ctx = null;
let enabled = true;
export function setSound(on) { enabled = !!on; }
function tone(freq, dur, type = 'sine', gain = 0.05, delay = 0) {
  if (!enabled) return;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch { /* audio not available */ }
}
export const sfx = {
  click: () => tone(520, 0.06, 'triangle', 0.04),
  correct: () => { tone(660, 0.1, 'sine', 0.06); tone(880, 0.16, 'sine', 0.06, 0.09); },
  wrong: () => tone(200, 0.18, 'sawtooth', 0.04),
  reward: () => { tone(523, 0.1, 'sine', 0.06); tone(659, 0.1, 'sine', 0.06, 0.08); tone(784, 0.2, 'sine', 0.07, 0.16); },
  coin: () => { tone(988, 0.06, 'square', 0.03); tone(1319, 0.09, 'square', 0.03, 0.05); },
  jump: () => tone(440, 0.1, 'sine', 0.03),
};
