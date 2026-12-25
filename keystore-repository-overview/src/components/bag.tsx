"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CREW_SIZE, FREE_SHIPPING_CENTS, MAX_QTY, money, priceCart, type Product } from "@/lib/shop";
import { klink } from "@/lib/sound";
import { reducedMotion } from "@/lib/swing";

const KEY = "klink-bag";
type Raw = Record<string, number>;
const EMPTY: Raw = {};
let snapshot: Raw | null = null;
const subs = new Set<() => void>();

function read(): Raw {
  if (snapshot) return snapshot;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    snapshot = v && typeof v === "object" && !Array.isArray(v) ? v : EMPTY;
  } catch {
    snapshot = EMPTY;
  }
  return snapshot!;
}
function write(next: Raw) {
  snapshot = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  subs.forEach((f) => f());
}
function subscribe(f: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { snapshot = null; f(); } };
  subs.add(f);
  addEventListener("storage", onStorage);
  return () => { subs.delete(f); removeEventListener("storage", onStorage); };
}

type Line = Product & { qty: number };
type Bag = {
  products: Product[];
  lines: Line[];
  count: number;
  totals: ReturnType<typeof priceCart>;
  add: (ids: number[], from?: Element | null) => void;
  setQty: (id: number, qty: number) => void;
  clear: () => void;
  open: () => void;
};
const Ctx = createContext<Bag | null>(null);
export const useBag = () => useContext(Ctx)!;

function flyToBag(from: Element) {
  const target = document.getElementById("bag-button");
  const img = from.tagName === "IMG" ? from : from.querySelector("img");
  if (!target || !img || reducedMotion()) return;
  const a = img.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const ghost = img.cloneNode() as HTMLImageElement;
  ghost.removeAttribute("id");
  ghost.alt = "";
  ghost.style.cssText = `position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;object-fit:contain;z-index:60;pointer-events:none`;
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  ghost.animate(
    [
      { transform: "none" },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.6 - 90}px) scale(.8) rotate(-160deg)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(-400deg)` },
    ],
    { duration: 650, easing: "cubic-bezier(.5,0,.7,1)" },
  ).onfinish = () => ghost.remove();
}

export function BagProvider({ products, children }: { products: Product[]; children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  const dialog = useRef<HTMLDialogElement>(null);
  const [said, setSaid] = useState("");

  const lines = useMemo(
    () => products.flatMap((p) => {
      const qty = Math.min(Math.floor(Number(raw[p.id])) || 0, p.stock, MAX_QTY);
      return qty > 0 ? [{ ...p, qty }] : [];
    }),
    [products, raw],
  );
  const totals = useMemo(() => priceCart(lines), [lines]);
  const count = lines.reduce((n, l) => n + l.qty, 0);

  const add = useCallback((ids: number[], from?: Element | null) => {
    const next = { ...read() };
    for (const id of ids) {
      const p = products.find((x) => x.id === id);
      if (p) next[id] = Math.min((next[id] ?? 0) + 1, p.stock, MAX_QTY);
    }
    write(next);
    klink(1);
    setSaid(`${ids.length === 1 ? products.find((p) => p.id === ids[0])?.name : `${ids.length} items`} added to bag`);
    if (from) flyToBag(from);
  }, [products]);
  const setQty = useCallback((id: number, qty: number) => {
    const next = { ...read() };
    if (qty > 0) next[id] = qty;
    else delete next[id];
    write(next);
  }, []);
  const clear = useCallback(() => write({}), []);
  const open = useCallback(() => dialog.current?.showModal(), []);
  const close = () => dialog.current?.close();

  const toFree = FREE_SHIPPING_CENTS - (totals.subtotal - totals.discount);

  return (
    <Ctx.Provider value={{ products, lines, count, totals, add, setQty, clear, open }}>
      {children}
      <p className="sr-only" aria-live="polite">{said}</p>
      <dialog
        ref={dialog}
        aria-label="Your bag"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="drawer fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-md bg-white text-ink"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between bg-sun px-5 py-3 sm:py-4">
            <h2 className="display text-4xl">Your bag</h2>
            <button className="btn bg-ink text-white" onClick={close}>Close</button>
          </div>
          {lines.length === 0 ? (
            <div className="grid flex-1 place-content-center justify-items-center gap-5 p-8 text-center">
              <Image src="/products/monster.webp" alt="" width={730} height={800} className="h-44 w-auto" />
              <p className="max-w-[24ch] text-lg">Nothing in here yet. Gus is judging you.</p>
              <Link href="/#shop" onClick={close} className="btn bg-cobalt text-white">Go to the shop</Link>
            </div>
          ) : (
            <>
              <ul className="flex-1 divide-y-2 divide-steel overflow-y-auto px-5">
                {lines.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 py-4 sm:gap-4">
                    <Image src={l.image} alt="" width={200} height={200} className="size-16 shrink-0 object-contain sm:size-20" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <Link href={`/p/${l.slug}`} onClick={close} className="text-lg font-bold hover:underline">{l.name}</Link>
                        <span className="font-bold tabular-nums">{money(l.priceCents * l.qty)}</span>
                      </div>
                      <Stepper line={l} />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="space-y-3 bg-steel p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:space-y-4">
                <p className="font-semibold">
                  {totals.discount === 0 && totals.charmCount > 0
                    ? `Add ${CREW_SIZE - totals.charmCount} more ${CREW_SIZE - totals.charmCount === 1 ? "charm" : "charms"} for 15% off all of them.`
                    : toFree > 0
                      ? `${money(toFree)} away from free delivery.`
                      : "Delivery is free on this one."}
                </p>
                <Totals />
                <Link href="/checkout" onClick={close} className="btn w-full bg-red text-white">Check out</Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </Ctx.Provider>
  );
}

export function Stepper({ line }: { line: Line }) {
  const { setQty } = useBag();
  const max = Math.min(line.stock, MAX_QTY);
  const b = "grid size-9 place-items-center rounded-[4px] bg-steel text-lg font-bold hover:bg-steel2 disabled:opacity-40";
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <button className={b} aria-label={`One less ${line.name}`} onClick={() => setQty(line.id, line.qty - 1)}>−</button>
      <span className="w-7 text-center font-bold tabular-nums">{line.qty}</span>
      <button className={b} aria-label={`One more ${line.name}`} disabled={line.qty >= max} onClick={() => setQty(line.id, line.qty + 1)}>+</button>
      <button className="ml-auto py-2 text-sm underline underline-offset-4 sm:ml-2" aria-label={`Remove ${line.name}`} onClick={() => setQty(line.id, 0)}>Remove</button>
    </div>
  );
}

export function Totals() {
  const { totals: t } = useBag();
  return (
    <dl className="space-y-1 tabular-nums [&>div]:flex [&>div]:justify-between">
      <div><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
      {t.discount > 0 && <div className="font-bold text-cobalt"><dt>Crew discount</dt><dd>−{money(t.discount)}</dd></div>}
      <div><dt>Delivery</dt><dd>{t.shipping ? money(t.shipping) : "Free"}</dd></div>
      <div className="pt-1 text-2xl font-black"><dt>Total</dt><dd>{money(t.total)}</dd></div>
    </dl>
  );
}
