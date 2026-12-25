"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminData, AdminProduct } from "@/lib/admin-data";
import { dateLabel, type Tab } from "@/lib/admin-utils";
import { money } from "@/lib/shop";
import { logout } from "./actions";
import { Icon, type IconName } from "./icons";
import { OrdersView } from "./orders";
import { ProductsView } from "./products";
import { SalesChart, SalesView, saleRows } from "./sales";
import { StorageView } from "./storage";
import { Badge, Empty } from "./ui";

const NAV: { tab: Tab; label: string; icon: IconName }[] = [
  { tab: "overview", label: "Overview", icon: "grid" },
  { tab: "products", label: "Products", icon: "box" },
  { tab: "orders", label: "Orders", icon: "bag" },
  { tab: "sales", label: "Sales", icon: "chart" },
  { tab: "storage", label: "Storage", icon: "cloud" },
];
const DESCRIPTIONS: Record<Tab, string> = {
  overview: "Your products, orders and sales. All in one place.",
  products: "Manage your lineup. Add photos, videos, prices and stock.",
  orders: "Every order, from checkout to delivery.",
  sales: "Track your revenue and record sales made outside the website.",
  storage: "Free image storage and downloadable backups of your records.",
};

export function Dashboard({ data, initialTab, cloud }: { data: AdminData; initialTab: Tab; cloud: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [toast, setToast] = useState("");
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 4500); return () => clearTimeout(t); }, [toast]);
  const go = (t: Tab) => { setTab(t); window.history.replaceState(null, "", `/admin?tab=${t}`); };
  const notify = (s: string) => setToast(s);
  return <main className="admin flex flex-col md:flex-row">
    <aside className="a-sidebar">
      <div className="a-sidebar-brand"><p className="text-2xl font-black tracking-tight font-stretch-[125%]">KLINK<span className="text-sun">.</span></p><p className="mt-1 text-xs text-[#9ba8c0]">THE OWNER&apos;S ROOM</p></div>
      <nav className="a-nav" aria-label="Admin navigation">{NAV.map((n) => <a key={n.tab} href={`/admin?tab=${n.tab}`} aria-current={tab === n.tab ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(n.tab); }}><Icon name={n.icon} size={20} />{n.label}{n.tab === "orders" && data.orders.filter((o) => o.status === "new").length > 0 && <span className="ml-auto rounded bg-sun px-1.5 text-xs font-bold text-ink">{data.orders.filter((o) => o.status === "new").length}</span>}</a>)}</nav>
      <div className="a-sidebar-bottom mt-auto grid gap-4"><div className="rounded-lg border border-[#34405a] p-3"><p className="flex items-center gap-2 text-sm font-bold"><span className={`size-2 rounded-full ${cloud ? "bg-sun" : "bg-[#7ce6ab]"}`} />{cloud ? "Cloudinary configured" : "Database storage"}</p><p className="mt-1 text-xs text-[#9ba8c0]">{cloud ? "Manage your image connection" : "Uploads work without a cloud key"}</p><button onClick={() => go("storage")} className="mt-3 text-xs font-bold text-sun">Storage settings →</button></div><Link href="/" className="flex items-center gap-2 text-sm text-[#b9c4d8] hover:text-white"><Icon name="external" size={18} />View shop</Link><form action={logout}><button className="flex items-center gap-2 text-sm text-[#b9c4d8] hover:text-white"><Icon name="logout" size={18} />Log out</button></form></div>
    </aside>
    <div className="a-content">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4"><div><p className="mb-2 text-xs font-bold uppercase tracking-[.12em] text-[#637087]">Klink / Admin</p><h1 className="a-title">{NAV.find((n) => n.tab === tab)?.label}</h1><p className="a-note mt-2">{DESCRIPTIONS[tab]}</p></div><div className="flex flex-wrap items-center gap-2"><form action={logout} className="md:hidden"><button className="a-btn ghost"><Icon name="logout" size={17} />Log out</button></form><button onClick={() => { router.refresh(); notify("Records refreshed."); }} className="a-btn ghost" title="Refresh records"><Icon name="clock" size={17} /><span className="max-sm:hidden">Refresh</span></button>{tab === "products" || tab === "overview" ? <button className="a-btn yellow" onClick={() => { go("products"); setEditing("new"); }}><Icon name="plus" size={18} />Add product</button> : <Link href="/" className="a-btn ghost">View shop<Icon name="external" size={16} /></Link>}</div></div>
      {tab === "overview" && <Overview data={data} go={go} />}
      {tab === "products" && <ProductsView data={data} notify={notify} editing={editing} setEditing={setEditing} />}
      {tab === "orders" && <OrdersView data={data} notify={notify} />}
      {tab === "sales" && <SalesView data={data} notify={notify} />}
      {tab === "storage" && <StorageView data={data} cloud={cloud} notify={notify} />}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#637087]"><span>Records are saved automatically. Export a backup any time.</span><form action={logout}><button className="font-bold text-ink underline underline-offset-4 md:hidden">Log out</button></form></div>
    </div>
    {toast && <div role="status" className="fixed bottom-5 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-lg bg-ink px-4 py-3 text-white shadow-xl"><Icon name="check" size={18} className="shrink-0 text-sun" /><span>{toast}</span><button className="a-icon !size-7" onClick={() => setToast("")} aria-label="Dismiss notification"><Icon name="close" size={16} /></button></div>}
  </main>;
}

function Overview({ data, go }: { data: AdminData; go: (t: Tab) => void }) {
  const sales = saleRows(data).filter((r) => r.status !== "cancelled");
  const revenue = sales.reduce((n, r) => n + r.net, 0);
  const stock = data.products.reduce((n, p) => n + p.stock, 0);
  const low = data.products.filter((p) => p.stock <= 5 && p.active);
  const stats = [
    { label: "Net sales", value: money(revenue), note: "All time · excludes delivery", icon: "chart" as const },
    { label: "Orders", value: data.orders.length, note: `${data.orders.filter((o) => o.status === "new").length} waiting to be packed`, icon: "bag" as const },
    { label: "Items in stock", value: stock, note: `${data.products.length} products in inventory`, icon: "box" as const },
    { label: "Low stock", value: low.length, note: "5 or fewer left", icon: "alert" as const },
  ];
  return <>
    <dl className="a-stats mb-5">{stats.map((s) => <div className="a-panel a-stat" key={s.label}><dt><Icon name={s.icon} size={18} />{s.label}</dt><dd>{s.value}</dd><small>{s.note}</small></div>)}</dl>
    <div className="mb-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <section className="a-panel p-5"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="a-heading">Sales snapshot</h2><button onClick={() => go("sales")} className="flex items-center gap-1 text-xs font-bold text-cobalt">View report<Icon name="arrow" size={14} /></button></div><SalesChart rows={sales} period="7" /><p className="a-note mt-1">Last 7 days · net merchandise revenue (USD)</p></section>
      <section className="a-panel p-5"><div className="mb-4 flex items-center justify-between"><h2 className="a-heading">Inventory check</h2><Icon name="box" size={20} className="text-cobalt" /></div>{low.length ? <ul className="space-y-3">{low.slice(0, 4).map((p) => <li key={p.id} className="flex items-center justify-between gap-3"><div className="a-product"><Image src={p.image} alt="" width={70} height={70} /><span>{p.name}</span></div><Badge status={p.stock ? "low" : "out"} /></li>)}</ul> : <div className="flex h-36 flex-col items-center justify-center gap-2 text-center"><span className="grid size-10 place-items-center rounded-full bg-[#e2f6e9] text-[#147b4a]"><Icon name="check" /></span><strong>Looking stocked.</strong><p className="a-note">No products are running low.</p></div>}<button onClick={() => go("products")} className="a-btn ghost mt-4 w-full">Manage inventory<Icon name="arrow" size={16} /></button></section>
    </div>
    <section className="a-panel overflow-hidden"><div className="flex items-center justify-between p-5"><h2 className="a-heading">Recent orders</h2><button onClick={() => go("orders")} className="flex items-center gap-1 text-xs font-bold text-cobalt">All orders<Icon name="arrow" size={14} /></button></div>{data.orders.length ? <div className="a-scroll"><table className="a-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th></tr></thead><tbody>{data.orders.slice(0, 5).map((o) => <tr key={o.id}><td><button onClick={() => go("orders")} className="font-bold text-cobalt">{o.code}</button></td><td>{o.name}</td><td className="a-note">{dateLabel(o.createdAt)}</td><td className="font-bold">{money(o.totalCents)}</td><td><Badge status={o.status} /></td></tr>)}</tbody></table></div> : <Empty title="Your first order starts here" icon="bag">Share your shop link. New orders will show up here automatically, and stock will update with each checkout.</Empty>}</section>
  </>;
}

