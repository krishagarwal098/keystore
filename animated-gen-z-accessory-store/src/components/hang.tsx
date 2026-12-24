"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { addSwinger, kick } from "@/lib/swing";
import { klink } from "@/lib/sound";

// Where each starter photo hangs from, as a fraction of its width.
const ANCHOR: Record<string, number> = { bolt: 0.524, carabiner: 0.366, rings: 0.285 };
export const anchorOf = (image: string) =>
  ANCHOR[image.match(/^\/products\/(\w+)\.webp$/)?.[1] ?? ""] ?? 0.5;

/** A product hanging on a chain. It sways with scrolling and when the pointer brushes past. */
export function Hang({
  image, alt, chain, size, priority,
}: { image: string; alt: string; chain: number | string; size: string; priority?: boolean }) {
  const chainRef = useRef<HTMLDivElement>(null);
  const charmRef = useRef<HTMLDivElement>(null);
  const swing = useRef<ReturnType<typeof addSwinger> | null>(null);
  const ax = anchorOf(image);

  useEffect(() => {
    swing.current = addSwinger(chainRef.current!, charmRef.current!);
    kick(swing.current.s, Math.random() > 0.5 ? 1.2 : -1.2);
    return () => swing.current?.remove();
  }, []);

  return (
    <div
      ref={chainRef}
      className="flex origin-top flex-col items-center"
      onPointerMove={(e) => swing.current && e.movementX && kick(swing.current.s, e.movementX * 0.035)}
      onPointerDown={() => {
        if (swing.current) kick(swing.current.s, 3);
        klink(0.5);
      }}
    >
      <div className="chain shrink-0" style={{ height: chain }} />
      <div ref={charmRef} className="-mt-1.5 origin-top" style={{ width: size, height: size }}>
        <Image
          src={image} alt={alt} width={800} height={800} priority={priority} draggable={false}
          className="mx-auto block h-full w-auto max-w-full object-contain object-top drop-shadow-[0_18px_14px_#0c102040]"
          style={{ transform: `translateX(${(0.5 - ax) * 100}%)` }}
        />
      </div>
    </div>
  );
}
