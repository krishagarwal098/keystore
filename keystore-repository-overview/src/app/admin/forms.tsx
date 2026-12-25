"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { CATEGORIES, money } from "@/lib/shop";
import { today } from "@/lib/admin-utils";
import type { AdminProduct } from "@/lib/admin-data";
import { login, recordSale, saveProduct, setup, type Result } from "./actions";
import { Icon } from "./icons";
import { Message } from "./ui";

export function PasswordForm({ mode, needsKey = false }: { mode: "setup" | "login"; needsKey?: boolean }) {
  const [r, action, busy] = useActionState(mode === "setup" ? setup : login, null);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="grid gap-5">
      {mode === "setup" && needsKey && <label className="a-label">Setup key<input name="setupKey" type="password" required autoComplete="off" className="a-field" placeholder="The ADMIN_SETUP_KEY from your server settings" /></label>}
      <label className="a-label">{mode === "setup" ? "Create owner password" : "Owner password"}
        <div className="relative">
          <input name="password" type={show ? "text" : "password"} required minLength={mode === "setup" ? 10 : 1} maxLength={200} autoComplete={mode === "setup" ? "new-password" : "current-password"} className="a-field !pr-14" placeholder={mode === "setup" ? "At least 10 characters" : "Enter your password"} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="a-icon absolute right-1 top-1"><Icon name={show ? "hide" : "eye"} /></button>
        </div>
      </label>
      <Message r={r} />
      <button className="a-btn yellow w-full" disabled={busy}>{busy ? "One moment…" : mode === "setup" ? "Create password & open admin" : "Log in"}<Icon name="arrow" size={18} /></button>
    </form>
  );
}

type Preview = { url: string; kind: "image" | "video"; name: string };

export function ProductForm({ product: p, saved }: { product?: AdminProduct; saved: (message: string) => void }) {
  const [r, action, busy] = useActionState(async (prev: Result, f: FormData) => {
    const result = await saveProduct(prev, f);
    if (result?.ok) saved(result.ok);
    return result;
  }, null);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);
  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const next = [...files].slice(0, 8).map((f) => { const url = URL.createObjectURL(f); urls.current.push(url); return { url, kind: "image" as const, name: f.name }; });
    setPreviews((v) => [...v, ...next].slice(0, 8));
  };
  const addVideo = (f: File | undefined) => {
    if (!f) return;
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    const url = URL.createObjectURL(f); urls.current.push(url); setVideoPreview(url);
  };
  return (
    <form action={action} className="a-form-grid">
      {p && <><input type="hidden" name="id" value={p.id} /><input type="hidden" name="stockBaseline" value={p.stock} /></>}
      <label className="a-label a-full">Product name<input name="name" required maxLength={60} defaultValue={p?.name} placeholder="e.g. Chrome Bear" className="a-field" /></label>
      <label className="a-label">Category<select name="category" defaultValue={p?.category ?? "charm"} className="a-field">{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="a-label">Price (USD)<input name="price" type="number" step="0.01" min="0.01" max="99999.99" required defaultValue={p ? (p.priceCents / 100).toFixed(2) : ""} placeholder="14.00" className="a-field" /></label>
      <label className="a-label">Stock quantity<input name="stock" type="number" min="0" max="1000000" step="1" required defaultValue={p?.stock ?? 10} className="a-field" /></label>
      <label className="a-label">Page colour<input name="accent" type="color" defaultValue={p?.accent ?? "#ffc91f"} className="a-field !p-1" /></label>
      <label className="a-label a-full">Short line<input name="tagline" maxLength={80} defaultValue={p?.tagline} placeholder="A short line that makes it stand out" className="a-field" /></label>
      <label className="a-label a-full">Description<textarea name="description" rows={3} maxLength={1000} defaultValue={p?.description} placeholder="What is it, what does it look like, and what does it clip to?" className="a-field" /></label>
      <div className="a-full">
        <label className="a-label" htmlFor="product-photos">Product photos</label>
        <div className="mt-2 rounded-lg border-2 border-dashed border-[#cbd4e0] bg-[#f8faff] p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addPhotos(e.dataTransfer.files); }}>
          <div className="flex items-center gap-4">
            {(previews[0]?.url || p?.image) ? <Image src={previews[0]?.url ?? p!.image} alt="Main product preview" width={100} height={100} unoptimized={!!previews[0]} className="size-20 shrink-0 object-contain" /> : <Icon name="upload" size={34} className="text-cobalt" />}
            <div className="min-w-0 flex-1"><input ref={photoInput} id="product-photos" name="photos" type="file" accept="image/png,image/jpeg,image/webp" multiple required={!p} onChange={(e) => addPhotos(e.target.files)} className="w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-ink file:px-3 file:py-2 file:font-bold file:text-white" /><p className="a-note mt-2">Choose up to 8 photos. The first photo becomes the main image. PNG, JPG or WebP, 4 MB each.</p></div>
          </div>
          {previews.length > 0 && <div className="mt-4 grid grid-cols-4 gap-2">{previews.map((x, i) => <div key={x.url} className="relative overflow-hidden rounded-md bg-white"><Image src={x.url} alt={x.name} width={120} height={120} unoptimized className="aspect-square w-full object-cover" /><span className="absolute bottom-1 left-1 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">{i === 0 ? "Main" : `Photo ${i + 1}`}</span></div>)}</div>}
        </div>
      </div>
      <div className="a-full">
        <label className="a-label" htmlFor="product-video">Product video (optional)</label>
        <div className="mt-2 rounded-lg border-2 border-dashed border-[#cbd4e0] bg-[#f8faff] p-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addVideo(e.dataTransfer.files[0]); }}>
          <div className="flex items-center gap-4">
            {videoPreview ? <video src={videoPreview} controls playsInline className="h-20 w-32 shrink-0 rounded-md object-cover" /> : <Icon name="play" size={34} className="text-cobalt" />}
            <div className="min-w-0 flex-1"><input ref={videoInput} id="product-video" name="video" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={(e) => addVideo(e.target.files?.[0])} className="w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-cobalt file:px-3 file:py-2 file:font-bold file:text-white" /><p className="a-note mt-2">MP4 or WebM works everywhere (MOV may not play in every browser). Up to 20 MB saved in the database, or 50 MB with Cloudinary.</p></div>
          </div>
        </div>
      </div>
      <label className="a-full flex cursor-pointer items-center gap-3"><input name="active" type="checkbox" defaultChecked={p?.active ?? true} className="size-5 accent-cobalt" /><span><strong>Show in the shop</strong><span className="a-note block">Uncheck to save as hidden. Existing orders keep their records.</span></span></label>
      <div className="a-full"><Message r={r} /></div>
      <button className="a-btn blue a-full" disabled={busy}>{busy ? "Saving…" : p ? "Save changes" : "Add product"}<Icon name={busy ? "clock" : "check"} size={18} /></button>
    </form>
  );
}

export function SaleForm({ products, saved }: { products: AdminProduct[]; saved: (message: string) => void }) {
  const [r, action, busy] = useActionState(async (prev: Result, f: FormData) => {
    const result = await recordSale(prev, f);
    if (result?.ok) saved(result.ok);
    return result;
  }, null);
  const [selected, set] = useState(products.find((p) => p.stock > 0)?.id ?? products[0]?.id);
  const p = products.find((x) => x.id === selected);
  return (
    <form action={action} className="a-form-grid">
      <p className="a-note a-full">For cash, markets, Instagram or other offline sales. This records a paid sale and removes the quantity from stock.</p>
      <label className="a-label a-full">Product<select name="productId" required value={selected ?? ""} onChange={(e) => set(Number(e.target.value))} className="a-field"><option value="" disabled>Choose a product</option>{products.map((p) => <option value={p.id} key={p.id} disabled={p.stock === 0}>{p.name} — {p.stock} in stock</option>)}</select></label>
      <label className="a-label">Quantity<input name="qty" type="number" min="1" max={p?.stock ?? 1} step="1" defaultValue="1" required className="a-field" /></label>
      <label className="a-label">Sale price each (USD)<input key={p?.id} name="price" type="number" min="0.01" step="0.01" max="99999.99" required defaultValue={p ? (p.priceCents / 100).toFixed(2) : ""} className="a-field" /></label>
      <label className="a-label">Date<input name="date" type="date" defaultValue={today()} max={today()} required className="a-field" /></label>
      <label className="a-label">Channel<select name="source" className="a-field"><option>In store</option><option>Instagram</option><option>Market</option><option>Other</option></select></label>
      <label className="a-label a-full">Note (optional)<textarea name="note" maxLength={500} rows={2} className="a-field" placeholder="Customer name, receipt number, etc." /></label>
      <div className="a-full"><Message r={r} /></div>
      <button className="a-btn blue a-full" disabled={busy || !p?.stock}>{busy ? "Saving…" : "Record paid sale"}<Icon name="check" size={18} /></button>
      {p && <p className="a-note a-full">Current price: {money(p.priceCents)}. Stock: {p.stock}. Dates are recorded in UTC.</p>}
    </form>
  );
}
