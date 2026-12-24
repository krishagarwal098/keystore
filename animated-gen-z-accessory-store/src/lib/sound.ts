// The "klink": a few detuned metallic partials, synthesised so there is no audio file to load.
let ctx: AudioContext | null = null;
let on = false;

export const soundOn = () => on;
export function setSound(v: boolean) {
  on = v;
  if (v) {
    ctx ??= new AudioContext();
    void ctx.resume();
    klink(1);
  }
}

export function klink(strength = 0.6) {
  if (!on || !ctx) return;
  const t = ctx.currentTime;
  const base = 2100 + Math.random() * 900;
  for (const [ratio, gain, len] of [[1, 0.5, 0.5], [1.51, 0.35, 0.35], [2.37, 0.25, 0.22], [3.12, 0.12, 0.12]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = base * ratio;
    g.gain.setValueAtTime(gain * strength * 0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len);
  }
}
