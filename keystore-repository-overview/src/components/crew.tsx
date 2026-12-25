"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { CREW_DISCOUNT, CREW_SIZE, money, type Product } from "@/lib/shop";
import { klink } from "@/lib/sound";
import { reducedMotion } from "@/lib/swing";
import { useBag } from "./bag";
import { anchorOf } from "./hang";

const MAX = 5;
type P = { x: number; y: number; px: number; py: number };
type Rope = { id: number; img: HTMLImageElement; ax: number; pts: P[]; slot: number };

/** Verlet ropes on a canvas. The last segment of each rope is the charm itself, so it can be grabbed and thrown. */
function useRig(canvas: React.RefObject<HTMLCanvasElement | null>, crew: Product[]) {
  const want = useRef(crew);
  useEffect(() => { want.current = crew; }, [crew]);

  useEffect(() => {
    const cv = canvas.current!;
    const g = cv.getContext("2d")!;
    const calm = reducedMotion();
    const clip = new window.Image();
    clip.src = "/products/carabiner.webp";
    let ropes: Rope[] = [];
    let W = 0, H = 0, S = 0, raf = 0, last = 0, lastHit = 0;
    let held: { rope: Rope; x: number; y: number } | null = null;

    const LINKS = 6;
    const seg = (r: Rope) => S * (0.022 + [0, 0.03, 0.008, 0.04, 0.02][r.slot % 5]);
    const size = () => S * 0.27;
    const anchor = (i: number, n: number) => ({ x: W / 2 + (i - (n - 1) / 2) * S * 0.05, y: S * 0.375 });

    const sync = () => {
      const ids = want.current.map((p) => p.id);
      ropes = ropes.filter((r) => ids.includes(r.id));
      want.current.forEach((p, i) => {
        if (ropes.some((r) => r.id === p.id)) return;
        const img = new window.Image();
        img.src = p.image;
        const side = i % 2 ? 1 : -1;
        const slot = [0, 1, 2, 3, 4].find((s) => !ropes.some((r) => r.slot === s)) ?? 0;
        ropes.push({
          id: p.id, img, ax: anchorOf(p.image), slot,
          pts: Array.from({ length: LINKS + 2 }, (_, k) => {
            const x = W / 2 + (calm ? 0 : side * k * S * 0.09), y = S * 0.37 + (calm ? k * S * 0.05 : 0);
            return { x, y, px: x, py: y };
          }),
        });
      });
      ropes.sort((a, b) => a.slot - b.slot);
    };

    const step = (now: number) => {
      ropes.forEach((r, i) => {
        const a = anchor(i, ropes.length);
        r.pts.forEach((p, k) => {
          if (k === 0) { p.x = p.px = a.x; p.y = p.py = a.y; return; }
          const drag = calm ? 0.9 : 0.988;
          const vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag;
          p.px = p.x; p.py = p.y;
          p.x += vx; p.y += vy + S * 0.0011;
        });
      });
      for (let it = 0; it < 14; it++) {
        for (const r of ropes) {
          for (let k = 1; k < r.pts.length; k++) {
            const a = r.pts[k - 1], b = r.pts[k];
            const len = k === r.pts.length - 1 ? size() * 0.62 : seg(r);
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
            const f = (d - len) / d;
            const wa = k === 1 ? 0 : k === r.pts.length - 1 ? 0.8 : 0.5;
            a.x += dx * f * wa; a.y += dy * f * wa;
            b.x -= dx * f * (1 - wa); b.y -= dy * f * (1 - wa);
          }
          if (held?.rope === r) {
            const e = r.pts[r.pts.length - 1];
            e.x += (held.x - e.x) * 0.5; e.y += (held.y - e.y) * 0.5;
          }
        }
        for (let i = 0; i < ropes.length; i++) for (let j = i + 1; j < ropes.length; j++) {
          const a = ropes[i].pts[LINKS + 1], b = ropes[j].pts[LINKS + 1];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = size() * (ropes.length > 3 ? 0.48 : 0.72);
          if (d < min) {
            const speed = Math.hypot(a.x - a.px - b.x + b.px, a.y - a.py - b.y + b.py);
            if (it === 0 && speed > S * 0.012 && now - lastHit > 90) { lastHit = now; klink(Math.min(1, speed / (S * 0.04))); }
            const f = ((min - d) / d) * 0.28;
            a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f;
          }
        }
      }
    };

    const draw = () => {
      g.clearRect(0, 0, W, H);
      if (clip.complete && clip.naturalWidth) {
        const h = S * 0.36;
        g.drawImage(clip, W / 2 - h * 0.28, S * 0.03, h * (clip.naturalWidth / clip.naturalHeight), h);
      }
      g.lineCap = "round";
      for (const r of ropes) {
        for (let k = 1; k <= LINKS; k++) {
          const a = r.pts[k - 1], b = r.pts[k];
          const ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
          g.save(); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2); g.rotate(ang);
          for (const [w, c] of [[S * 0.0085, "#59646f"], [S * 0.0036, "#eef2f5"]] as const) {
            g.lineWidth = w; g.strokeStyle = c;
            g.beginPath(); g.ellipse(0, 0, len * 0.6, k % 2 ? S * 0.011 : S * 0.003, 0, 0, 7); g.stroke();
          }
          g.restore();
        }
      }
      for (const r of ropes) {
        if (!r.img.complete || !r.img.naturalWidth) continue;
        const a = r.pts[LINKS], b = r.pts[LINKS + 1];
        const k = size() / Math.max(r.img.naturalWidth, r.img.naturalHeight);
        const w = r.img.naturalWidth * k, h = r.img.naturalHeight * k;
        g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
        g.drawImage(r.img, -w * r.ax, -S * 0.012, w, h);
        g.restore();
      }
    };

    let acc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      acc = Math.min(acc + now - last, 50);
      last = now;
      sync();
      for (; acc >= 16; acc -= 16) step(now);
      draw();
    };
    const resize = () => {
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
      W = r.width; H = r.height; S = Math.min(H, W * 1.25);
      cv.width = W * dpr; cv.height = H * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      ropes = [];
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); }
    });
    io.observe(cv);

    const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const near = (p: { x: number; y: number }) => ropes
      .map((rope) => ({ rope, d: Math.hypot(rope.pts[LINKS + 1].x - p.x, rope.pts[LINKS + 1].y - p.y) }))
      .filter((c) => c.d < size() * 0.62).sort((a, b) => a.d - b.d)[0]?.rope;
    const down = (e: PointerEvent) => {
      const p = at(e), rope = near(p);
      if (!rope) return;
      held = { rope, ...p };
      cv.setPointerCapture(e.pointerId);
      klink(0.4);
    };
    const move = (e: PointerEvent) => {
      const p = at(e);
      if (held) Object.assign(held, p);
      cv.style.cursor = held ? "grabbing" : near(p) ? "grab" : "";
    };
    const up = () => { held = null; };
    // Only block touch scrolling when the finger actually lands on a charm.
    const touch = (e: TouchEvent) => { if (held) e.preventDefault(); };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("touchstart", touch, { passive: false });
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("touchstart", touch);
    };
  }, [canvas]);
}

export function Crew({ products }: { products: Product[] }) {
  const { add } = useBag();
  const charms = useMemo(() => products.filter((p) => p.category === "charm"), [products]);
  const clip = products.find((p) => p.slug === "carabiner" && p.stock > 0);
  const [ids, setIds] = useState<number[]>(() => charms.filter((c) => c.stock > 0).slice(0, 3).map((c) => c.id));
  const [withClip, setWithClip] = useState(true);
  const [added, setAdded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const crew = useMemo(() => ids.flatMap((id) => charms.find((c) => c.id === id) ?? []), [ids, charms]);
  useRig(canvas, crew);

  const full = crew.length >= CREW_SIZE;
  const sum = crew.reduce((n, c) => n + c.priceCents, 0);
  const extra = clip && withClip ? clip.priceCents : 0;
  const total = sum - (full ? Math.round(sum * CREW_DISCOUNT) : 0) + extra;

  const toggle = (id: number) => {
    setAdded(false);
    klink(0.7);
    setIds((v) => (v.includes(id) ? v.filter((x) => x !== id) : v.length < MAX ? [...v, id] : v));
  };

  if (!charms.length) return null;
  return (
    <section id="crew" className="grid bg-ink text-white lg:grid-cols-[1.15fr_1fr]">
      <div className="relative">
        <canvas ref={canvas} role="img" aria-label={`Your key ring: ${crew.map((c) => c.name).join(", ") || "empty"}`} className="block h-[27rem] w-full select-none sm:h-[46rem]" />
        <p className="pb-5 text-center text-steel lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-4 lg:pb-0">Grab one and throw it.</p>
      </div>
      <div className="flex flex-col justify-center gap-6 bg-ink2 px-4 py-10 sm:gap-7 sm:px-10 sm:py-14">
        <h2 className="display text-[clamp(3.5rem,7.5vw,7rem)]">Build a crew</h2>
        <p className="max-w-[44ch] text-lg">
          Hang up to {MAX} charms on one clip. With {CREW_SIZE} or more, every charm is 15% off.
        </p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Choose charms">
          {charms.map((c) => {
            const on = ids.includes(c.id);
            return (
              <button
                key={c.id} aria-pressed={on} disabled={c.stock === 0 || (!on && ids.length >= MAX)} onClick={() => toggle(c.id)}
                className={`flex flex-col items-center gap-2 rounded-[4px] p-3 transition-colors disabled:opacity-40 ${on ? "bg-sun text-ink" : "bg-ink text-white hover:bg-cobalt"}`}
              >
                <Image src={c.image} alt="" width={200} height={200} className="h-20 w-full object-contain" />
                <span className="font-bold leading-tight">{c.name}</span>
                <span className="text-sm tabular-nums">{c.stock ? money(c.priceCents) : "Sold out"}</span>
              </button>
            );
          })}
        </div>
        {clip && (
          <label className="flex cursor-pointer items-center gap-3 text-lg">
            <input type="checkbox" checked={withClip} onChange={(e) => { setWithClip(e.target.checked); setAdded(false); }} className="size-6 accent-sun" />
            Include the {clip.name} ({money(clip.priceCents)})
          </label>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="tabular-nums" aria-live="polite">
            <span className="text-5xl font-black">{money(total)}</span>
            {full && <s className="ml-3 text-xl text-steel2">{money(sum + extra)}</s>}
          </p>
          <button
            className="btn bg-red text-white max-sm:w-full" disabled={!crew.length}
            onClick={(e) => { add([...ids, ...(extra ? [clip!.id] : [])], e.currentTarget.closest("section")!.querySelector('[aria-pressed="true"]')); setAdded(true); }}
          >
            {added ? "In your bag. Add again?" : "Add crew to bag"}
          </button>
        </div>
      </div>
    </section>
  );
}
