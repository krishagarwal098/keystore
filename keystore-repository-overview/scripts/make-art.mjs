// Renders the starter product cut-outs (transparent WebP) from SVG.
// Run: node scripts/make-art.mjs   ->  public/products/*.webp
// Sizes match the aspect ratios the hero, shop rack and bag expect.
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = new URL("../public/products/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const INK = "#0c1020";
const stops = (s) => s.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("");
const lin = (id, s, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
const rad = (id, s, cx = 0.35, cy = 0.3, r = 0.8) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
const STEEL = lin("steel", [[0, "#ffffff"], [0.35, "#aab6c1"], [0.7, "#5f6b76"], [1, "#c9d3db"]]);
const CHROME = rad("chrome", [[0, "#ffffff"], [0.22, "#e3eaf0"], [0.55, "#8795a3"], [1, "#2a3340"]]);
const O = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
const shine = (x, y, rx, ry, rot = -30, op = 0.6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${op}" transform="rotate(${rot} ${x} ${y})"/>`;
const eyelet = (x, y, r = 34) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${INK}" stroke-width="${r * 0.55 + 8}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="url(#steel)" stroke-width="${r * 0.55}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.12}" fill="#fff"/>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${STEEL}${CHROME}</defs>${body}</svg>`;

// Deterministic pseudo random so the art is the same on every run.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const art = {};

art.bear = svg(464, 800, `
  <defs>${rad("pink", [[0, "#ffd6dc"], [1, "#a8566a"]])}</defs>
  <g ${O} stroke-width="10" fill="url(#chrome)">
    <circle cx="70" cy="92" r="62"/><circle cx="394" cy="92" r="62"/>
    <ellipse cx="62" cy="520" rx="58" ry="110" transform="rotate(14 62 520)"/><ellipse cx="402" cy="520" rx="58" ry="110" transform="rotate(-14 402 520)"/>
    <ellipse cx="130" cy="728" rx="92" ry="62"/><ellipse cx="334" cy="728" rx="92" ry="62"/>
    <ellipse cx="232" cy="560" rx="186" ry="205"/>
    <ellipse cx="232" cy="238" rx="206" ry="190"/>
  </g>
  <circle cx="68" cy="88" r="30" fill="url(#pink)" opacity=".9"/><circle cx="396" cy="88" r="30" fill="url(#pink)" opacity=".9"/>
  <ellipse cx="232" cy="560" rx="104" ry="120" fill="#fff" opacity=".18"/>
  <ellipse cx="232" cy="305" rx="92" ry="64" fill="#eef3f7" ${O} stroke-width="10"/>
  <ellipse cx="232" cy="276" rx="34" ry="22" fill="${INK}"/>${shine(224, 268, 10, 5, -20, 0.8)}
  <path d="M232 298v22M200 330q32 22 64 0" fill="none" ${O} stroke-width="10"/>
  <circle cx="160" cy="218" r="14" fill="${INK}"/><circle cx="304" cy="218" r="14" fill="${INK}"/>
  ${shine(150, 160, 70, 26, -28, 0.75)}${shine(120, 520, 24, 80, 12, 0.55)}${shine(180, 700, 40, 12, -10, 0.5)}
  ${eyelet(232, 44, 30)}`);

art.heart = (() => {
  const d = "M369 760C120 585 30 440 30 290C30 160 130 78 240 78C305 78 345 108 369 150C393 108 433 78 498 78C609 78 709 160 709 290C709 440 618 585 369 760Z";
  return svg(739, 800, `
  <defs>${rad("red", [[0, "#ff7a6b"], [0.45, "#e8231a"], [1, "#7e0c08"]], 0.33, 0.28, 0.85)}</defs>
  <path d="${d}" fill="none" stroke="${INK}" stroke-width="62" stroke-linejoin="round"/>
  <path d="${d}" fill="url(#red)"/>
  <path d="${d}" fill="none" stroke="url(#steel)" stroke-width="40" stroke-linejoin="round"/>
  <path d="${d}" fill="none" stroke="#f4f7f9" stroke-width="11" stroke-dasharray="0 54" stroke-linecap="round"/>
  <path d="${d}" fill="none" stroke="#5f6b76" stroke-width="11" stroke-dasharray="0 54" stroke-dashoffset="-3" stroke-linecap="round" opacity=".55"/>
  <path d="M120 250C115 190 160 150 215 148" fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" opacity=".55"/>
  <ellipse cx="190" cy="215" rx="16" ry="9" fill="#fff" opacity=".9" transform="rotate(-30 190 215)"/>
  ${eyelet(369, 78, 34)}`);
})();

art.bolt = svg(350, 800, `
  <defs>${lin("gold", [[0, "#fff6b0"], [0.4, "#ffc91f"], [1, "#b2690a"]], 0.4, 1)}</defs>
  <path d="M150 128H292L222 340H302L104 772L150 472H54Z" fill="url(#gold)" stroke="${INK}" stroke-width="64" stroke-linejoin="round"/>
  <path d="M150 128H292L222 340H302L104 772L150 472H54Z" fill="url(#gold)" stroke="url(#gold)" stroke-width="40" stroke-linejoin="round"/>
  <path d="M164 156H262L196 360M120 640L156 500" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" opacity=".6"/>
  <path d="M236 420L130 690" fill="none" stroke="#a15c06" stroke-width="16" stroke-linecap="round" opacity=".4"/>
  ${eyelet(183, 82, 36)}`);

art.planet = (() => {
  const r = "rotate(-18 428 470)";
  return svg(856, 800, `
  <defs>${rad("globe", [[0, "#a9c4ff"], [0.4, "#2f55ff"], [1, "#081a73"]], 0.35, 0.3, 0.85)}${lin("ring", [[0, "#fff0a0"], [0.5, "#ffc91f"], [1, "#b2690a"]])}</defs>
  <g transform="${r}"><path d="M28 470A400 90 0 0 1 828 470" fill="none" stroke="${INK}" stroke-width="62"/><path d="M28 470A400 90 0 0 1 828 470" fill="none" stroke="url(#ring)" stroke-width="40"/></g>
  <circle cx="428" cy="470" r="292" fill="url(#globe)" ${O} stroke-width="10"/>
  <path d="M170 400C300 330 420 470 560 400S720 440 700 470M150 540C300 480 420 600 590 530M230 300C330 250 440 320 520 270" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" opacity=".28"/>
  ${shine(300, 330, 80, 34, -35, 0.6)}
  <g transform="${r}"><path d="M28 470A400 90 0 0 0 828 470" fill="none" stroke="${INK}" stroke-width="62"/><path d="M28 470A400 90 0 0 0 828 470" fill="none" stroke="url(#ring)" stroke-width="40"/><path d="M120 520A340 70 0 0 0 740 520" fill="none" stroke="#fff" stroke-width="8" opacity=".6"/></g>
  ${eyelet(428, 160, 34)}`);
})();

art.cassette = svg(951, 800, `
  <defs>${lin("teal", [[0, "#58e6d4"], [1, "#0c8590"]])}${lin("org", [[0, "#ff9a5e"], [1, "#e8531a"]])}</defs>
  <rect x="48" y="196" width="856" height="556" rx="44" fill="url(#teal)" ${O} stroke-width="10"/>
  <rect x="106" y="246" width="740" height="250" rx="22" fill="url(#org)" ${O} stroke-width="10"/>
  <rect x="150" y="286" width="652" height="100" rx="10" fill="#fff7ea" stroke="${INK}" stroke-width="6"/>
  <path d="M180 322h420M180 352h300" stroke="#c9b9a0" stroke-width="5"/>
  <rect x="290" y="520" width="372" height="170" rx="26" fill="#102a33" ${O} stroke-width="10"/>
  <circle cx="380" cy="605" r="54" fill="#eaf1f4" ${O} stroke-width="10"/><circle cx="572" cy="605" r="54" fill="#eaf1f4" ${O} stroke-width="10"/>
  <g fill="${INK}"><circle cx="380" cy="605" r="14"/><circle cx="572" cy="605" r="14"/></g>
  <g stroke="${INK}" stroke-width="8"><path d="M380 560v14M380 636v14M335 605h14M411 605h14M572 560v14M572 636v14M527 605h14M603 605h14"/></g>
  <path d="M120 720l50-26h610l50 26" fill="none" stroke="${INK}" stroke-width="8" opacity=".5"/>
  <g fill="url(#steel)" ${O} stroke-width="6"><circle cx="100" cy="246" r="15"/><circle cx="852" cy="246" r="15"/><circle cx="100" cy="702" r="15"/><circle cx="852" cy="702" r="15"/></g>
  ${shine(210, 236, 120, 12, 0, 0.45)}
  ${eyelet(476, 150, 34)}`);

art.monster = (() => {
  const cx = 365, cy = 470, N = 72;
  let d = "";
  for (let i = 0; i < N * 2; i++) {
    const a = (i / (N * 2)) * Math.PI * 2;
    const rr = 270 + (i % 2 ? 26 + rnd() * 16 : -4 + rnd() * 6);
    d += `${i ? "L" : "M"}${(cx + Math.cos(a) * rr * 1.04).toFixed(1)} ${(cy + Math.sin(a) * rr * 0.98).toFixed(1)}`;
  }
  let fur = "";
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 2, rr = 60 + rnd() * 215, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, l = 22 + rnd() * 22, t = a + (rnd() - 0.5) * 0.7;
    fur += `M${x.toFixed(0)} ${y.toFixed(0)}l${(Math.cos(t) * l).toFixed(0)} ${(Math.sin(t) * l).toFixed(0)}`;
  }
  return svg(730, 800, `
  <defs>${rad("fur", [[0, "#efff9a"], [0.5, "#a6e32f"], [1, "#4a9412"]], 0.38, 0.3, 0.85)}${lin("horn", [[0, "#fff6dc"], [1, "#d4a95e"]], 1, 0)}</defs>
  <path d="M170 250L205 70L300 215Z" fill="url(#horn)" ${O} stroke-width="10"/><path d="M560 250L525 70L430 215Z" fill="url(#horn)" ${O} stroke-width="10"/>
  <path d="${d}Z" fill="url(#fur)" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/>
  <path d="${fur}" stroke="#3d7d0c" stroke-width="5" stroke-linecap="round" opacity=".45"/>
  <circle cx="365" cy="420" r="112" fill="#fff" ${O} stroke-width="10"/><circle cx="378" cy="432" r="58" fill="#7a3df0" ${O} stroke-width="10"/><circle cx="380" cy="434" r="30" fill="${INK}"/>
  <circle cx="398" cy="410" r="13" fill="#fff"/><circle cx="360" cy="452" r="6" fill="#fff"/>
  <path d="M240 590Q365 690 490 590Q365 640 240 590Z" fill="${INK}" ${O} stroke-width="10"/>
  <path d="M290 612l16 44 24-30zM440 612l-16 44-24-30z" fill="#fff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
  ${shine(210, 340, 70, 26, -40, 0.4)}
  ${eyelet(365, 172, 32)}`);
})();

art.shades = (() => {
  const v = "M44 160C44 108 150 88 300 88H780C930 88 1036 108 1036 160C1036 280 940 338 800 338C690 338 610 280 540 214C470 280 390 338 280 338C140 338 44 280 44 160Z";
  return svg(1080, 400, `
  <defs>${lin("lens", [[0, "#ff3b2a"], [0.55, "#e8231a"], [1, "#ff9a3d"]])}${lin("frame", [[0, "#7b8695"], [1, "#2b323d"]])}</defs>
  <path d="M48 168L6 150M1032 168L1074 150" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
  <path d="M48 168L6 150M1032 168L1074 150" stroke="url(#frame)" stroke-width="16" stroke-linecap="round"/>
  <path d="${v}" fill="url(#lens)" stroke="${INK}" stroke-width="40" stroke-linejoin="round"/>
  <path d="${v}" fill="url(#lens)" stroke="url(#frame)" stroke-width="22" stroke-linejoin="round"/>
  <path d="M110 150C250 112 400 120 470 150M600 150C700 118 860 112 990 150" stroke="#fff" stroke-width="26" stroke-linecap="round" opacity=".5" fill="none"/>
  <path d="M170 230C230 270 330 290 420 262" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".35" fill="none"/>
  <path d="M60 104H1020" stroke="url(#frame)" stroke-width="16" stroke-linecap="round"/>
  ${eyelet(540, 62, 24)}`);
})();

art.carabiner = svg(472, 800, `
  <defs>${lin("orange", [[0, "#ff9a5e"], [0.5, "#ff6a2a"], [1, "#c93a0a"]], 1, 0.4)}</defs>
  <path d="M130 215Q130 168 188 168H322Q392 168 392 236V678Q392 742 326 742H196Q130 742 130 678Z" fill="none" stroke="${INK}" stroke-width="78" stroke-linejoin="round"/>
  <path d="M130 215Q130 168 188 168H322Q392 168 392 236V678Q392 742 326 742H196Q130 742 130 678Z" fill="none" stroke="url(#orange)" stroke-width="56" stroke-linejoin="round"/>
  <path d="M150 230V690" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>
  <rect x="368" y="300" width="50" height="320" rx="22" fill="url(#steel)" ${O} stroke-width="10"/>
  <path d="M393 330v260" stroke="#fff" stroke-width="6" opacity=".7" stroke-linecap="round"/>
  ${eyelet(173, 104, 42)}`);

art.strap = (() => {
  const cols = [["#e8231a", "#ff8f80"], ["#ffc91f", "#fff0a0"], ["#2348f5", "#9ab0ff"], ["#ff6fae", "#ffc2dc"], ["#ffffff", "#ffffff"]];
  let defs = "", beads = "";
  cols.forEach(([c, h], i) => { defs += rad(`b${i}`, [[0, h], [0.55, c], [1, "#0c102080"]], 0.35, 0.3, 0.8); });
  let n = 0;
  for (let y = 190; y <= 720; y += 76, n++) {
    if (n % 4 === 3) {
      beads += `<path d="M177 ${y - 46}l15 31 34 5-25 24 6 34-30-17-30 17 6-34-25-24 34-5z" fill="url(#chrome)" ${O} stroke-width="7"/>`;
    } else {
      const i = n % 5;
      beads += `<circle cx="177" cy="${y}" r="44" fill="url(#b${i})" ${O} stroke-width="8"/>${shine(162, y - 16, 14, 8, -35, 0.85)}`;
    }
  }
  return svg(354, 800, `
  <defs>${defs}</defs>
  <path d="M177 90V760" stroke="${INK}" stroke-width="22"/><path d="M177 90V760" stroke="#5a6574" stroke-width="10"/>
  <path d="M118 150Q118 52 177 52Q236 52 236 150" fill="none" stroke="${INK}" stroke-width="34" stroke-linecap="round"/>
  <path d="M118 150Q118 52 177 52Q236 52 236 150" fill="none" stroke="#2348f5" stroke-width="20" stroke-linecap="round"/>
  ${beads}
  <rect x="147" y="738" width="60" height="44" rx="14" fill="url(#steel)" ${O} stroke-width="8"/>`);
})();

art.rings = svg(900, 800, `
  <defs>${lin("gold", [[0, "#fff0a0"], [0.5, "#ffc91f"], [1, "#a8620a"]])}${lin("hot", [[0, "#ffe27a"], [0.45, "#ff7a3d"], [1, "#b01e10"]])}${rad("dome", [[0, "#b7c9ff"], [0.5, "#2348f5"], [1, "#0a1a7a"]])}${rad("redp", [[0, "#ff8d80"], [1, "#a8140c"]])}</defs>
  <circle cx="500" cy="440" r="116" fill="none" stroke="${INK}" stroke-width="64"/><circle cx="500" cy="440" r="116" fill="none" stroke="url(#steel)" stroke-width="42"/>
  <ellipse cx="500" cy="318" rx="62" ry="50" fill="url(#dome)" ${O} stroke-width="10"/>${shine(484, 300, 20, 11, -30, 0.8)}
  <circle cx="742" cy="590" r="124" fill="none" stroke="${INK}" stroke-width="82"/><circle cx="742" cy="590" r="124" fill="none" stroke="url(#hot)" stroke-width="60"/>
  <path d="M640 520C690 560 700 520 740 560S800 520 846 570M630 610C690 650 720 600 770 650" fill="none" stroke="#fff" stroke-width="9" opacity=".5" stroke-linecap="round"/>
  <circle cx="257" cy="300" r="132" fill="none" stroke="${INK}" stroke-width="66"/><circle cx="257" cy="300" r="132" fill="none" stroke="url(#gold)" stroke-width="44"/>
  <circle cx="257" cy="178" r="62" fill="url(#redp)" ${O} stroke-width="10"/><path d="M257 138l12 26 28 4-20 20 5 28-25-14-25 14 5-28-20-20 28-4z" fill="url(#gold)" ${O} stroke-width="5"/>
  ${eyelet(257, 56, 38)}`);

const done = [];
for (const [slug, s] of Object.entries(art)) {
  const w = Number(s.match(/width="(\d+)"/)[1]);
  await sharp(Buffer.from(s), { density: 144 }).resize({ width: w }).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}${slug}.webp`);
  done.push(slug);
}
console.log("rendered", done.join(", "));
