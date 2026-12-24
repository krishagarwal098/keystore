"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { klink } from "@/lib/sound";
import { reducedMotion } from "@/lib/swing";

// Units are hundredths of the stage, measured from its centre. `far` is how hard a piece reacts to scroll and pointer.
const LINEUP = [
  { src: "carabiner", x: -66, y: 2, mx: -40, my: 8, w: 36, h: 61, r: -20, d: 0.25, far: 0.6, fx: "-90vw", fy: "-20vh", spin: -240 },
  { src: "strap", x: 68, y: 4, mx: 41, my: 9, w: 27, h: 61, r: 16, d: 0.35, far: 0.6, fx: "90vw", fy: "-30vh", spin: 200 },
  { src: "bolt", x: 9, y: -24, mx: 1, my: -33, w: 21, h: 48, r: 12, d: 0.5, far: 0.8, fx: "10vw", fy: "-110vh", spin: 300 },
  { src: "planet", x: -31, y: -22, mx: -27, my: -33, w: 46, h: 43, r: -8, d: 0.6, far: 1, fx: "-80vw", fy: "-70vh", spin: -180 },
  { src: "cassette", x: 37, y: -21, mx: 26, my: -35, w: 44, h: 37, r: 11, d: 0.7, far: 1, fx: "80vw", fy: "-60vh", spin: 220 },
  { src: "monster", x: -37, y: 21, mx: -27, my: 30, w: 48, h: 53, r: -7, d: 0.85, far: 1.4, fx: "-90vw", fy: "60vh", spin: -160 },
  { src: "heart", x: 37, y: 22, mx: 28, my: 31, w: 46, h: 50, r: 10, d: 0.95, far: 1.4, fx: "90vw", fy: "60vh", spin: 160 },
  { src: "bear", x: 0, y: 8, mx: 0, my: 9, w: 46, h: 79, r: 0, d: 1.15, far: 1.8, fx: "0px", fy: "110vh", spin: 90 },
  { src: "shades", x: 0, y: -8.5, mx: 0, my: -7.5, w: 27, h: 10, r: 0, d: 1.75, far: 1.8, fx: "0px", fy: "-100vh", spin: 360 },
];

type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: string };

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const burst = useRef<(x: number, y: number, n: number) => void>(() => {});

  useEffect(() => {
    const cv = canvas.current!;
    const el = root.current!;
    if (reducedMotion()) return;
    const g = cv.getContext("2d")!;
    const sparks: Spark[] = [];
    let raf = 0;
    const draw = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vx *= 0.96; s.vy = s.vy * 0.96 + 0.32; s.life -= 0.022;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        g.strokeStyle = s.hue;
        g.globalAlpha = Math.min(1, s.life * 2);
        g.lineWidth = 1 + s.life * 3.5;
        g.lineCap = "round";
        g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 2.4, s.y - s.vy * 2.4); g.stroke();
      }
      raf = sparks.length ? requestAnimationFrame(draw) : 0;
    };
    burst.current = (x, y, n) => {
      const r = cv.getBoundingClientRect();
      if (cv.width !== Math.round(r.width)) { cv.width = r.width; cv.height = r.height; }
      for (let i = 0; i < n && sparks.length < 400; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 4 + Math.random() * 17;
        sparks.push({ x: x - r.left, y: y - r.top, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, life: 0.5 + Math.random() * 0.5, hue: ["#ffc91f", "#ffffff", "#ff6a3d"][i % 3] });
      }
      raf ||= requestAnimationFrame(draw);
    };

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia(el);
    mm.add({ phone: "(max-width: 639px)", big: "(min-width: 640px)" }, (c) => {
      const phone = !!c.conditions?.phone;
      // Scrolling flies the camera through the line-up and into the shop. Phones get a shorter, calmer version.
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5 } });
      el.querySelectorAll<HTMLElement>("[data-piece]").forEach((node, i) => {
        const p = LINEUP[i];
        const x = phone ? p.mx : p.x, y = phone ? p.my : p.y;
        tl.to(node, {
          x: () => x * p.far * innerWidth * (phone ? 0.028 : 0.011),
          y: () => (y - 6) * p.far * innerHeight * (phone ? 0.012 : 0.02),
          scale: 1 + p.far * (phone ? 0.5 : 1.3),
          rotation: x * (phone ? 0.4 : 0.7),
          ease: "power2.in", duration: 1,
        }, 0);
      });
      tl.to("[data-title]", phone ? { yPercent: -30, opacity: 0, ease: "power1.in", duration: 0.8 } : { scale: 1.25, yPercent: 45, ease: "power1.in", duration: 1 }, 0)
        .to("[data-cta]", { opacity: 0, duration: 0.25 }, 0);
      if (!phone) tl.to("[data-sky]", { backgroundColor: "#d6dde3", ease: "none", duration: 0.35 }, 0.65);
    });

    const movers = [...el.querySelectorAll<HTMLElement>("[data-tilt]")].map((n, i) => ({
      x: gsap.quickTo(n, "x", { duration: 0.6, ease: "power3" }),
      y: gsap.quickTo(n, "y", { duration: 0.6, ease: "power3" }),
      far: LINEUP[i].far,
    }));
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      for (const m of movers) { m.x(-nx * m.far * 34); m.y(-ny * m.far * 20); }
    };
    el.addEventListener("pointermove", onMove);

    return () => {
      mm.revert();
      el.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      burst.current = () => {};
    };
  }, []);

  const hit = (node: Element, n: number) => {
    const r = node.getBoundingClientRect();
    burst.current(r.left + r.width / 2, r.top + r.height / 2, n);
    klink(0.8);
  };

  return (
    <section ref={root} className="relative h-[150vh] motion-reduce:h-auto sm:h-[190vh]">
      <div data-sky className="sticky top-16 flex h-[calc(100svh-4rem)] min-h-[34rem] flex-col overflow-hidden bg-cobalt">
        <div aria-hidden className="rays absolute left-1/2 top-[38%] -ml-[90vmax] -mt-[90vmax] size-[180vmax]" />
        <div className="jolt relative flex min-h-0 flex-1 flex-col">
          <div className="stage relative z-10 min-h-0 flex-1">
            <div className="lineup absolute inset-0" role="img" aria-label="The KLINK line-up: a chrome bear in a red visor, with a fuzzy monster, riveted heart, planet, cassette, gold bolt, bead strap and carabiner">
              {LINEUP.map((p) => (
                <div
                  key={p.src} data-piece className="piece"
                  style={{ "--dx": p.x, "--dy": p.y, "--mx": p.mx, "--my": p.my, "--w": p.w, "--h": p.h, "--r": `${p.r}deg`, "--d": `${p.d}s`, "--fx": p.fx, "--fy": p.fy, "--spin": `${p.spin}deg` } as CSSProperties}
                >
                  <div data-tilt>
                    <div
                      className="piece-in"
                      onAnimationEnd={(e) => e.animationName === "fly" && hit(e.currentTarget, p.src === "shades" ? 90 : 26)}
                      onPointerDown={(e) => {
                        hit(e.currentTarget, 36);
                        if (!reducedMotion()) {
                          e.currentTarget.animate(
                            [{ transform: `rotate(${p.r}deg)` }, { transform: `rotate(${p.r + 14}deg) scale(1.1)`, offset: 0.25 }, { transform: `rotate(${p.r - 7}deg)`, offset: 0.6 }, { transform: `rotate(${p.r}deg)` }],
                            { duration: 600, easing: "ease-out" },
                          );
                        }
                      }}
                    >
                      <Image src={`/products/${p.src}.webp`} alt="" width={800} height={Math.round((800 * p.h) / p.w)} priority draggable={false} className="h-auto w-full select-none drop-shadow-[0_14px_16px_#0c102059]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <h1 data-title className="display relative z-20 sm:-mt-[2vh] px-[2vw] text-center text-[min(22vw,12.5svh)] leading-[0.95] text-white sm:leading-[0.84] sm:whitespace-nowrap sm:text-[min(18.8vw,36svh)]">
            <span className="slam inline-block" style={{ "--d": "1.3s" } as CSSProperties}>Keys,</span>{" "}
            <span className="slam inline-block" style={{ "--d": "1.45s" } as CSSProperties}>assemble</span>
          </h1>
        </div>
        <div data-cta className="relative z-20 flex flex-col items-center justify-between gap-4 px-5 pb-5 pt-4 text-white sm:flex-row sm:pb-6 sm:pt-5 sm:px-[2.6vw]">
          <p className="max-w-[46ch] text-center text-base font-medium leading-snug sm:text-left sm:text-lg">
            Keychains, bag charms and accessories that look better as a team.
          </p>
          <div className="flex w-full gap-3 sm:w-auto">
            <a href="#shop" className="btn flex-1 bg-sun text-ink sm:flex-none">Shop the line-up</a>
            <a href="#crew" className="btn flex-1 bg-ink text-white sm:flex-none">Build a crew</a>
          </div>
        </div>
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-30 size-full" />
      </div>
    </section>
  );
}
