"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ProductMedia } from "@/lib/media";
import { klink } from "@/lib/sound";

function Icon({ name, size = 20 }: { name: "play" | "close" | "left" | "right" | "expand"; size?: number }) {
  const paths = {
    play: <><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/></>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    left: <path d="m15 5-7 7 7 7"/>,
    right: <path d="m9 5 7 7-7 7"/>,
    expand: <><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></>,
  }[name];
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{paths}</svg>;
}

export function Gallery({ media, name, accent }: { media: ProductMedia[]; name: string; accent: string }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const safe = Math.max(0, Math.min(index, media.length - 1));
  const item = media[safe];
  const go = useCallback((n: number) => { setIndex((i) => (i + n + media.length) % media.length); klink(0.35); }, [media.length]);
  const select = (n: number) => { setIndex(n); klink(0.35); };

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [lightbox, go]);

  useEffect(() => { if (item?.kind === "video") video.current?.pause(); }, [item?.id, item?.kind]);

  if (!item) return null;
  const nav = <><button onClick={() => go(-1)} aria-label="Previous photo or video" className="absolute left-3 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-ink/75 text-white backdrop-blur hover:bg-ink"><Icon name="left" /></button><button onClick={() => go(1)} aria-label="Next photo or video" className="absolute right-3 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-ink/75 text-white backdrop-blur hover:bg-ink"><Icon name="right" /></button></>;
  const zoomStyle: CSSProperties | undefined = item.zoom ? { transform: `scale(${item.zoom})`, transformOrigin: item.focus ?? "50% 50%" } : undefined;
  return <>
    <div className="relative w-full min-w-0 overflow-hidden rounded-[4px] bg-white/20 shadow-[0_24px_50px_-20px_#0c102055]" onTouchStart={(e) => setTouchX(e.touches[0].clientX)} onTouchEnd={(e) => { if (touchX === null) return; const dx = e.changedTouches[0].clientX - touchX; if (Math.abs(dx) > 45) go(dx > 0 ? -1 : 1); setTouchX(null); }}>
      {item.kind === "video" ? <video ref={video} key={item.id} src={item.url} poster={item.poster || undefined} controls playsInline preload="metadata" className="aspect-square w-full bg-ink object-contain" aria-label={`${name} video`} /> : <button onClick={() => setLightbox(true)} aria-label={`View ${name} photo fullscreen`} className="block w-full"><span className="block aspect-square w-full overflow-hidden"><Image key={item.id} src={item.url} alt={`${name} — ${item.caption || "product photo"}`} width={1200} height={1200} priority={safe === 0} className="h-full w-full object-contain drop-shadow-[0_18px_14px_#0c102040]" style={zoomStyle} /></span></button>}
      {media.length > 1 && nav}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-full bg-ink/75 px-3 py-1.5 text-xs font-bold text-white"><Icon name={item.kind === "video" ? "play" : "expand"} size={15} />{item.caption || (item.kind === "video" ? "Video" : "Photo")} · {safe + 1}/{media.length}</div>
      {item.kind === "image" && <button onClick={() => setLightbox(true)} aria-label="Open fullscreen" className="absolute right-3 top-3 z-20 grid size-11 place-items-center rounded-full bg-ink/75 text-white backdrop-blur hover:bg-ink"><Icon name="expand" /></button>}
    </div>
    {media.length > 1 && <div className="no-bar mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Product media">
      {media.map((m, i) => <button key={m.id} role="tab" aria-selected={i === safe} aria-label={`${m.kind === "video" ? "Video" : "Photo"} ${i + 1}: ${m.caption || name}`} onClick={() => select(i)} className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-[4px] bg-white/25 transition ${i === safe ? "ring-4" : "opacity-70 hover:opacity-100"}`} style={i === safe ? ({ "--tw-ring-color": accent } as React.CSSProperties) : undefined}>
        {m.kind === "video" ? <><video src={m.url} poster={m.poster || undefined} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-hidden /><span className="absolute inset-0 grid place-items-center bg-ink/35 text-white"><Icon name="play" size={22} /></span></> : <span className="block h-full w-full overflow-hidden"><Image src={m.url} alt="" width={160} height={160} className="h-full w-full object-contain" style={m.zoom ? { transform: `scale(${m.zoom})`, transformOrigin: m.focus ?? "50% 50%" } : undefined} /></span>}
      </button>)}
    </div>}
    {lightbox && item.kind === "image" && <div role="dialog" aria-modal="true" aria-label={`${name} fullscreen photo`} style={{ backgroundColor: "rgba(12,16,32,0.97)" }} className="fixed inset-0 z-[80] flex items-center justify-center p-4" onClick={() => setLightbox(false)}>
      <button aria-label="Close fullscreen" className="absolute right-4 top-4 z-30 grid size-12 place-items-center rounded-full bg-white text-ink"><Icon name="close" /></button>
      <div className="relative max-h-full max-w-6xl" onClick={(e) => e.stopPropagation()}>{nav}<span className="block max-h-[86svh] overflow-hidden"><Image src={item.url} alt={`${name} — ${item.caption || "product photo"}`} width={1600} height={1600} className="max-h-[86svh] w-auto object-contain" style={zoomStyle} /></span></div>
      <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink">{item.caption || "Photo"} · {safe + 1}/{media.length}</p>
    </div>}
  </>;
}
