// Tiny WebAudio voice: footsteps, ink chimes, task bells, water and wind.
// Everything is synthesized; the game loads no sound files.
export function createAudio() {
  let ctx = null, muted = false;
  const ensure = () => {
    if (!ctx && typeof window !== 'undefined' && window.AudioContext) ctx = new window.AudioContext();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (freq, dur, type = 'sine', gain = 0.08, slide = 0) => {
    if (muted || !ensure()) return;
    const t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  };
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    step: () => tone(90 + Math.random() * 40, 0.07, 'triangle', 0.02),
    ink: () => tone(880, 0.12, 'sine', 0.035, 220),
    pickup: () => { tone(523, 0.12); setTimeout(() => tone(784, 0.16), 90); },
    complete: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 110)),
    waystone: () => tone(1318, 0.3, 'sine', 0.06, 330),
    board: () => tone(330, 0.15, 'square', 0.03, 110),
    splash: () => tone(220, 0.25, 'sine', 0.05, -120),
    win: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.08), i * 150)),
  };
}
