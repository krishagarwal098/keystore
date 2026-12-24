"use client";

import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, money, type Category, type Product } from "@/lib/shop";
import { kickAll } from "@/lib/swing";
import { useBag } from "./bag";
import { Hang } from "./hang";

const CHAINS = [54, 96, 36, 78];

export function Rack({ items }: { items: Product[] }) {
  const { add, lines } = useBag();
  return (
    <ul className="grid grid-cols-2 overflow-x-clip [--chain-k:0.45] sm:[--chain-k:1] lg:grid-cols-4">
      {items.map((p, i) => {
        const inBag = lines.find((l) => l.id === p.id)?.qty ?? 0;
        const out = p.stock <= inBag;
        return (
          <li key={p.id} className="flex flex-col pb-10 sm:pb-14">
            <div className="rail relative z-10" />
            <Link href={`/p/${p.slug}`} className="group flex flex-1 flex-col" draggable={false}>
              <div className="-mt-1 flex h-[13.5rem] justify-center sm:h-[23rem]" data-hang>
                <Hang image={p.image} alt={p.name} chain={`calc(${CHAINS[i % 4]}px * var(--chain-k))`} size="max(min(38vw, 10rem), min(17vw, 15.5rem))" />
              </div>
              <div className="px-3 text-center sm:px-6 sm:text-left">
                <h3 className="display text-[clamp(1.75rem,3.4vw,2.9rem)] transition-[font-stretch] duration-300 group-hover:font-stretch-[80%]">{p.name}</h3>
                <p className="mt-2 max-sm:hidden">{p.tagline}</p>
              </div>
            </Link>
            <div className="mt-2 flex flex-col items-stretch gap-2 px-3 text-center sm:mt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 sm:text-left">
              <span className="text-xl font-bold tabular-nums">{money(p.priceCents)}</span>
              <button
                className="btn !min-h-11 bg-ink !px-3 text-white hover:bg-cobalt" disabled={out}
                aria-label={out ? `${p.name}: ${p.stock ? "all remaining stock is in your bag" : "sold out"}` : `Add ${p.name} to bag`}
                onClick={(e) => add([p.id], e.currentTarget.closest("li")!.querySelector("[data-hang]"))}
              >
                {p.stock === 0 ? "Sold out" : out ? "All in bag" : "Add to bag"}
              </button>
            </div>
          </li>
        );
      })}
      {/* Carry the rail across to the edge when the last row isn't full. */}
      {Array.from({ length: (4 - (items.length % 4)) % 4 }, (_, i) => (
        <li key={`gap-${i}`} aria-hidden className={i < items.length % 2 ? "" : "max-lg:hidden"}><div className="rail" /></li>
      ))}
    </ul>
  );
}

export function Shop({ products }: { products: Product[] }) {
  const [cat, setCat] = useState<Category | "all">("all");
  const shown = cat === "all" ? products : products.filter((p) => p.category === cat);
  const tabs: [Category | "all", string][] = [["all", "Everything"], ...(Object.entries(CATEGORIES) as [Category, string][])];
  return (
    <section id="shop" className="bg-steel pt-16">
      <div className="flex flex-col gap-5 px-3 pb-8 sm:gap-6 sm:px-6 sm:pb-10 lg:flex-row lg:items-end lg:justify-between">
        <h2 className="display text-[clamp(3.2rem,9vw,8rem)]">Pick your fighter</h2>
        <div className="no-bar -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter products">
          {tabs.map(([k, label]) => (
            <button key={k} aria-pressed={cat === k} className={`btn !min-h-11 shrink-0 whitespace-nowrap !px-4 ${cat === k ? "bg-red text-white" : "bg-white text-ink"}`}
              onClick={() => { setCat(k); kickAll(2.4); }}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {shown.length ? <Rack items={shown} /> : <p className="px-3 pb-24 text-xl sm:px-6">Nothing on this rail right now. Try another one.</p>}
    </section>
  );
}
