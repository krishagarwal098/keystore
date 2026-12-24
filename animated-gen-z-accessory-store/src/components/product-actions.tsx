"use client";

import { useState } from "react";
import { money, type Product } from "@/lib/shop";
import { useBag } from "./bag";

export function ProductActions({ product }: { product: Product }) {
  const { add, open, lines } = useBag();
  const [qty, setQty] = useState(1);
  const inBag = lines.find((l) => l.id === product.id)?.qty ?? 0;
  const remaining = Math.max(0, product.stock - inBag);
  const out = remaining === 0;
  const buy = () => {
    const from = document.querySelector("[data-product]");
    for (let i = 0; i < qty; i++) add([product.id], i === 0 ? from : undefined);
  };
  return <div className="grid gap-4">
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center rounded-[4px] bg-white text-ink" aria-label="Quantity">
        <button aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="grid size-12 place-items-center text-xl font-black disabled:opacity-40">−</button>
        <span className="w-10 text-center text-lg font-black tabular-nums" aria-live="polite">{qty}</span>
        <button aria-label="Increase quantity" disabled={qty >= Math.max(1, remaining)} onClick={() => setQty(qty + 1)} className="grid size-12 place-items-center text-xl font-black disabled:opacity-40">+</button>
      </div>
      <button className="btn min-h-12 flex-1 bg-ink text-white sm:flex-none" disabled={out} onClick={buy}>{product.stock === 0 ? "Sold out" : out ? "All in your bag" : `Add ${qty} to bag`}</button>
      {inBag > 0 && <button className="btn min-h-12 bg-white text-ink" onClick={open}>{inBag} in bag</button>}
    </div>
    <p className="font-bold tabular-nums">{money(product.priceCents * qty)}{qty > 1 ? ` · ${money(product.priceCents)} each` : ""}</p>
    {product.stock > 0 && product.stock <= 5 && <p className="font-bold">Only {product.stock} left.</p>}
  </div>;
}
