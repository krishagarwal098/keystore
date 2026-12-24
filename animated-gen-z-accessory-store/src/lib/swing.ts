// One shared loop drives every hanging product as a two-part pendulum:
// the chain swings, and the charm lags behind it.
type Swinger = { chain: HTMLElement; charm: HTMLElement; a: number; av: number; b: number; bv: number; k: number };

const swingers = new Set<Swinger>();
let raf = 0;

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function tick() {
  let awake = false;
  for (const s of swingers) {
    if (Math.abs(s.a) + Math.abs(s.b) + Math.abs(s.av) + Math.abs(s.bv) < 0.02) continue;
    awake = true;
    s.av = (s.av - s.a * s.k) * 0.978;
    s.a = Math.max(-38, Math.min(38, s.a + s.av));
    s.bv = (s.bv - s.b * s.k * 2.4 - s.av * 0.16) * 0.965;
    s.b = Math.max(-45, Math.min(45, s.b + s.bv));
    s.chain.style.transform = `rotate(${s.a.toFixed(2)}deg)`;
    s.charm.style.transform = `rotate(${s.b.toFixed(2)}deg)`;
  }
  raf = awake ? requestAnimationFrame(tick) : 0;
}

export function kick(s: Swinger, force: number) {
  if (reducedMotion()) return;
  s.av += Math.max(-3.5, Math.min(3.5, force));
  raf ||= requestAnimationFrame(tick);
}

export function kickAll(force: number) {
  for (const s of swingers) kick(s, force * (0.6 + Math.random() * 0.8));
}

let lastY = 0;
function onScroll() {
  const dy = scrollY - lastY;
  lastY = scrollY;
  let i = 0;
  for (const s of swingers) kick(s, Math.max(-1, Math.min(1, dy * 0.006)) * (i++ % 2 ? 1 : -0.8));
}

export function addSwinger(chain: HTMLElement, charm: HTMLElement) {
  const s: Swinger = { chain, charm, a: 0, av: 0, b: 0, bv: 0, k: 0.006 + Math.random() * 0.004 };
  if (!swingers.size) {
    lastY = scrollY;
    addEventListener("scroll", onScroll, { passive: true });
  }
  swingers.add(s);
  return {
    s,
    remove() {
      swingers.delete(s);
      if (!swingers.size) removeEventListener("scroll", onScroll);
    },
  };
}
