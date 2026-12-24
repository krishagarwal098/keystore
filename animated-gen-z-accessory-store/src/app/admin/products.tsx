"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AdminData, AdminProduct } from "@/lib/admin-data";
import { dateLabel } from "@/lib/admin-utils";
import { CATEGORIES, money } from "@/lib/shop";
import { deleteMedia, toggleProduct } from "./actions";
import { ProductForm } from "./forms";
import { Icon } from "./icons";
import { Badge, Empty, Modal } from "./ui";

export function ProductsView({ data, notify, editing, setEditing }: { data: AdminData; notify: (s: string) => void; editing: AdminProduct | "new" | null; setEditing: (p: AdminProduct | "new" | null) => void }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [filter, setFilter] = useState("all");
  const [history, setHistory] = useState<AdminProduct | null>(null);
  const [mediaProduct, setMediaProduct] = useState<AdminProduct | null>(null);
  const [pending, start] = useTransition();
  const shown = data.products.filter((p) => (category === "all" || p.category === category) && `${p.name} ${p.slug}`.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || (filter === "low" && p.stock > 0 && p.stock <= 5) || (filter === "out" && p.stock === 0) || (filter === "hidden" && !p.active)));
  const toggle = (p: AdminProduct) => start(async () => {
    const f = new FormData(); f.set("id", String(p.id));
    const r = await toggleProduct(null, f); notify(r?.error ?? r?.ok ?? ""); router.refresh();
  });
  const sold = (p: AdminProduct) => data.orders.filter((o) => o.status !== "cancelled").flatMap((o) => o.items).filter((i) => i.productId === p.id).reduce((n, i) => n + i.qty, 0) + data.manual.filter((s) => s.productId === p.id).reduce((n, s) => n + s.qty, 0);
  const actions = (p: AdminProduct) => <>
    <button className="a-icon" title="Edit product" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Icon name="edit" size={18} /></button>
    <button className="a-icon" title="Manage gallery" aria-label={`Manage gallery for ${p.name}`} onClick={() => setMediaProduct(p)}><Icon name="play" size={18} /></button>
    <button className="a-icon" title="Stock history" aria-label={`Stock history for ${p.name}`} onClick={() => setHistory(p)}><Icon name="clock" size={18} /></button>
    <button className="a-icon" title={p.active ? "Hide from shop" : "Show in shop"} aria-label={`${p.active ? "Hide" : "Show"} ${p.name}`} disabled={pending} onClick={() => toggle(p)}><Icon name={p.active ? "hide" : "eye"} size={18} /></button>
  </>;
  return <>
    <div className="a-panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0f5] p-4">
        <label className="relative min-w-0 flex-1"><Icon name="search" size={18} className="pointer-events-none absolute left-3 top-3 text-[#637087]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products…" aria-label="Search products" className="a-field !pl-10" /></label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Product category" className="a-field !w-auto"><option value="all">All categories</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Inventory filter" className="a-field !w-auto"><option value="all">All stock</option><option value="low">Low stock (1–5)</option><option value="out">Sold out</option><option value="hidden">Hidden products</option></select>
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="a-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Sold</th><th>Media</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{shown.map((p) => <tr key={p.id}>
            <td><div className="a-product"><Image src={p.image} alt="" width={100} height={100} /><div><span>{p.name}</span><small>#{String(p.id).padStart(4, "0")}</small></div></div></td>
            <td className="a-muted">{CATEGORIES[p.category as keyof typeof CATEGORIES] ?? p.category}</td>
            <td className="font-bold tabular-nums">{money(p.priceCents)}</td>
            <td><span className="font-bold tabular-nums">{p.stock}</span>{p.stock <= 5 && <span className="ml-2"><Badge status={p.stock ? "low" : "out"} /></span>}</td>
            <td className="font-bold tabular-nums">{sold(p)}</td>
            <td className="a-muted">{data.media.filter((m) => m.productId === p.id).length} items</td>
            <td><Badge status={p.active ? "live" : "hidden"} /></td>
            <td><div className="flex justify-end">{actions(p)}</div></td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="divide-y divide-[#edf0f5] md:hidden">{shown.map((p) => <article key={p.id} className="p-4">
        <div className="flex items-start justify-between gap-3"><div className="a-product"><Image src={p.image} alt="" width={100} height={100} /><div><span>{p.name}</span><small>{CATEGORIES[p.category as keyof typeof CATEGORIES] ?? p.category}</small></div></div><span className="font-bold tabular-nums">{money(p.priceCents)}</span></div>
        <div className="mt-3 flex items-center justify-between"><div className="flex items-center gap-2"><Badge status={p.active ? "live" : "hidden"} /><span className="a-muted">{p.stock} in stock · {sold(p)} sold · {data.media.filter((m) => m.productId === p.id).length} media</span>{p.stock <= 5 && <Badge status={p.stock ? "low" : "out"} />}</div><div className="flex">{actions(p)}</div></div>
      </article>)}</div>
      {!shown.length && <Empty title="No products match">Try another search or filter, or add your first product.</Empty>}
      <div className="flex items-center justify-between border-t border-[#edf0f5] px-4 py-3 text-xs text-[#637087]"><span>{shown.length} of {data.products.length} products</span><a href="/api/admin/export?type=products" className="flex items-center gap-2 font-bold text-cobalt"><Icon name="download" size={16} />Export inventory</a></div>
    </div>
    <Modal open={!!editing} title={editing === "new" ? "Add a product" : "Edit product"} close={() => setEditing(null)}>
      {editing && <ProductForm key={editing === "new" ? "new" : `${editing.id}-${editing.stock}`} product={editing === "new" ? undefined : editing} saved={(s) => { notify(s); setEditing(null); router.refresh(); }} />}
    </Modal>
    <Modal open={!!mediaProduct} title={mediaProduct ? `${mediaProduct.name}: gallery` : "Gallery"} close={() => setMediaProduct(null)}>
      {mediaProduct && <GalleryManager product={mediaProduct} media={data.media.filter((m) => m.productId === mediaProduct.id)} notify={notify} />}
    </Modal>
    <Modal open={!!history} title={history ? `${history.name}: stock history` : "Stock history"} close={() => setHistory(null)}>
      {history && <>
        <p className="a-note mb-5">Current stock: <strong className="text-ink">{history.stock}</strong>. Every stock edit, checkout and cancellation is recorded here.</p>
        {data.movements.filter((m) => m.productId === history.id).length ? <ul className="space-y-3">{data.movements.filter((m) => m.productId === history.id).map((m) => <li key={m.id} className="flex items-center justify-between gap-3 border-b border-[#edf0f5] pb-3"><div><strong>{m.note || m.kind}</strong><p className="a-note">{dateLabel(m.createdAt)} • {m.before} → {m.after}</p></div><span className={`font-bold tabular-nums ${m.delta > 0 ? "text-[#147b4a]" : "text-red"}`}>{m.delta > 0 ? "+" : ""}{m.delta}</span></li>)}</ul> : <Empty title="No stock changes yet" icon="clock">New stock edits, sales and cancellations will appear here.</Empty>}
        <Link href={`/p/${history.slug}`} target="_blank" className="a-btn ghost mt-5 w-full">View in shop<Icon name="external" size={16} /></Link>
      </>}
    </Modal>
  </>;
}

function GalleryManager({ product, media, notify }: { product: AdminProduct; media: AdminData["media"]; notify: (s: string) => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const remove = (id: number) => start(async () => { const f = new FormData(); f.set("id", String(id)); const r = await deleteMedia(null, f); notify(r?.error ?? r?.ok ?? ""); router.refresh(); });
  return <div className="space-y-4">
    <p className="a-note">The main photo is {product.image}. Extra photos and videos appear on the product detail page. Upload more from Edit product.</p>
    {media.length ? <ul className="grid grid-cols-2 gap-3">{media.map((m) => <li key={m.id} className="overflow-hidden rounded-lg border border-[#dce2ec] bg-[#f6f8fb]">
      {m.kind === "video" ? <video src={m.url} controls playsInline className="aspect-square w-full object-cover" /> : <Image src={m.url} alt={m.caption || product.name} width={240} height={240} className="aspect-square w-full object-contain" />}
      <div className="flex items-center justify-between gap-2 p-2"><div className="min-w-0"><p className="truncate text-xs font-bold">{m.caption || (m.kind === "video" ? "Video" : "Photo")}</p><p className="a-note">{m.kind === "video" ? "Video" : "Photo"}</p></div><button disabled={pending || product.image === m.url} onClick={() => remove(m.id)} className="a-icon" title={product.image === m.url ? "Main photo cannot be removed" : "Remove media"} aria-label={`Remove ${m.caption || m.kind}`}><Icon name="trash" size={17} /></button></div>
    </li>)}</ul> : <Empty title="No extra media yet" icon="play">Open Edit product and upload more photos or a video. Starter products automatically show other catalogue photos as detail views.</Empty>}
    <Link href={`/p/${product.slug}`} target="_blank" className="a-btn ghost w-full">View detail page<Icon name="external" size={16} /></Link>
  </div>;
}
