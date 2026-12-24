"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Stepper, Totals, useBag } from "@/components/bag";
import { money } from "@/lib/shop";

const FIELDS = [
  { name: "name", label: "Full name", auto: "name", max: 100, wide: true },
  { name: "email", label: "Email", auto: "email", type: "email", max: 200 },
  { name: "phone", label: "Phone", auto: "tel", type: "tel", max: 40 },
  { name: "address", label: "Street address", auto: "street-address", max: 300, wide: true },
  { name: "city", label: "City", auto: "address-level2", max: 100 },
  { name: "postal", label: "Postal code", auto: "postal-code", max: 20 },
  { name: "country", label: "Country", auto: "country-name", max: 80, wide: true },
];

export function CheckoutForm() {
  const { lines, totals, clear } = useBag();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "idle") return;
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(e.currentTarget)),
          items: lines.map((l) => ({ id: l.id, qty: l.qty })),
          expectedTotal: totals.total,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setState("done");
      router.push(`/order/${data.code}`);
      clear();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't reach the shop. Check your connection and try again.");
      setState("idle");
    }
  }

  if (state === "done") return <p className="display py-24 text-center text-6xl">Order placed</p>;
  if (!lines.length) {
    return (
      <div className="grid justify-items-start gap-6 py-10">
        <h1 className="display text-[clamp(3.5rem,9vw,8rem)]">Your bag is empty</h1>
        <Link href="/#shop" className="btn bg-cobalt text-white">Go to the shop</Link>
      </div>
    );
  }
  return (
    <>
      <h1 className="display text-[clamp(3.5rem,9vw,8rem)]">Checkout</h1>
      <div className="mt-6 grid sm:mt-10 items-start gap-10 lg:grid-cols-[1.3fr_1fr]">
        <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.name} className={`grid gap-1.5 font-bold ${f.wide ? "sm:col-span-2" : ""}`}>
              {f.label}
              <input name={f.name} type={f.type ?? "text"} autoComplete={f.auto} maxLength={f.max} required className="field" />
            </label>
          ))}
          <label className="grid gap-1.5 font-bold sm:col-span-2">
            Note for the shop (optional)
            <textarea name="note" rows={3} maxLength={500} className="field" />
          </label>
          <p className="text-lg sm:col-span-2">You pay {money(totals.total)} on delivery. No card needed now.</p>
          {error && <p role="alert" className="rounded-[4px] bg-red p-4 font-bold text-white sm:col-span-2">{error}</p>}
          <button className="btn bg-red text-white sm:col-span-2" disabled={state !== "idle"}>
            {state === "sending" ? "Placing order…" : "Place order"}
          </button>
        </form>
        <aside className="bg-white p-5 max-lg:order-first sm:p-6 lg:sticky lg:top-24" aria-label="Order summary">
          <ul className="mb-5 divide-y-2 divide-steel">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-4 first:pt-0 sm:gap-4">
                <Image src={l.image} alt="" width={160} height={160} className="size-14 shrink-0 object-contain sm:size-16" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3"><p className="text-lg font-bold">{l.name}</p><span className="font-bold tabular-nums">{money(l.priceCents * l.qty)}</span></div>
                  <Stepper line={l} />
                </div>
              </li>
            ))}
          </ul>
          <Totals />
        </aside>
      </div>
    </>
  );
}
