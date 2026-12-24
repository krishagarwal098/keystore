"use client";

import { type Product } from "@/lib/shop";
import { useBag } from "./bag";

export function Buy({ product }: { product: Product }) {
  const { add, open, lines } = useBag();
  const inBag = lines.find((l) => l.id === product.id)?.qty ?? 0;
  const out = product.stock <= inBag;
  return (
    <div className="flex flex-1 flex-wrap gap-3 sm:flex-none">
      <button className="btn flex-1 bg-ink text-white sm:flex-none" disabled={out} onClick={() => add([product.id], document.querySelector("[data-product]"))}>
        {product.stock === 0 ? "Sold out" : out ? "All remaining stock is in your bag" : "Add to bag"}
      </button>
      {inBag > 0 && <button className="btn bg-white text-ink" onClick={open}>{inBag} in your bag</button>}
    </div>
  );
}
