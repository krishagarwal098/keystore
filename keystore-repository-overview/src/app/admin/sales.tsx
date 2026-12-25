"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { AdminData } from "@/lib/admin-data";
import { dateLabel, dayKey, downloadCSV, periodStart, shortDate, today, type SaleRow } from "@/lib/admin-utils";
import { money } from "@/lib/shop";
import { SaleForm } from "./forms";
import { Icon } from "./icons";
import { Badge, Empty, Modal } from "./ui";

export function saleRows(data: AdminData): SaleRow[] {
  return [
    ...data.orders.map((o) => ({
      id: `o-${o.id}`, title: o.code, date: o.createdAt, qty: o.items.reduce((n, i) => n + i.qty, 0),
      gross: o.subtotalCents, discount: o.discountCents, net: o.subtotalCents - o.discountCents,
      status: o.status, source: "Online", detail: o.items.map((i) => `${i.qty} × ${i.name}`).join(", "), image: o.items[0]?.image ?? "/products/bear.webp", collected: o.status === "delivered",
    })),
    ...data.manual.map((s) => ({
      id: `m-${s.id}`, title: s.name, date: s.createdAt, qty: s.qty, gross: s.totalCents,
      discount: 0, net: s.totalCents, status: "paid", source: s.source, image: s.image, collected: true,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export function SalesChart({ rows, period = "30" }: { rows: SaleRow[]; period?: string }) {
  const { points, max } = useMemo(() => {
    const active = rows.filter((r) => r.status !== "cancelled");
    const start = periodStart(period);
    const end = new Date(); end.setUTCHours(0, 0, 0, 0);
    let first = start ? new Date(start + "T00:00:00Z") : active.length ? new Date(active[active.length - 1].date) : new Date(end);
    first.setUTCHours(0, 0, 0, 0);
    if (first > end) first = new Date(end);
    const span = Math.max(1, Math.round((end.getTime() - first.getTime()) / 864e5) + 1);
    const n = Math.min(period === "7" ? 7 : 30, span);
    const points = Array.from({ length: n }, (_, i) => {
      const from = new Date(first.getTime() + Math.floor(i * span / n) * 864e5);
      const to = new Date(first.getTime() + Math.floor((i + 1) * span / n) * 864e5);
      const value = active.filter((r) => { const t = new Date(r.date).getTime(); return t >= from.getTime() && t < to.getTime(); }).reduce((sum, r) => sum + r.net, 0);
      return { date: dayKey(from), value };
    });
    // Include the final day in the final bucket.
    points[points.length - 1].value = active.filter((r) => {
      const t = new Date(r.date).getTime(), from = new Date(first.getTime() + Math.floor((n - 1) * span / n) * 864e5);
      return t >= from.getTime() && t < end.getTime() + 864e5;
    }).reduce((sum, r) => sum + r.net, 0);
    return { points, max: Math.max(1000, ...points.map((p) => p.value)) };
  }, [rows, period]);
  const W = 660, H = 180, L = 48, R = 15, T = 16, B = 30;
  const x = (i: number) => L + i * (W - L - R) / Math.max(1, points.length - 1);
  const y = (v: number) => H - B - v / max * (H - B - T);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${H - B} L${x(0)},${H - B} Z`;
  return <div className="relative"><svg className="a-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sales revenue by day"><defs><linearGradient id="sales-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2348f5" stopOpacity=".22" /><stop offset="100%" stopColor="#2348f5" stopOpacity="0" /></linearGradient></defs>
    {[0, 0.5, 1].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v * max)} y2={y(v * max)} stroke="#e4e9f1" strokeDasharray="4 4" /><text x={L - 8} y={y(v * max) + 4} textAnchor="end">{v * max >= 10000 ? `$${Math.round(v * max / 100)}` : money(v * max)}</text></g>)}
    <path d={area} fill="url(#sales-fill)" /><path d={line} fill="none" stroke="#2348f5" strokeWidth="3" strokeLinejoin="round" />
    {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r={p.value ? 4 : 2} fill={p.value ? "#2348f5" : "#b9c4d8"}><title>{`${p.date}: ${money(p.value)}`}</title></circle>)}
    {[...new Set([0, Math.floor(points.length / 2), points.length - 1])].map((i) => <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}>{shortDate(points[i].date)}</text>)}
  </svg>{!rows.some((r) => r.status !== "cancelled") && <p className="absolute inset-x-0 top-1/3 text-center text-sm font-semibold text-[#637087]">No sales yet. Your chart starts with your first order.</p>}</div>;
}

export function SalesView({ data, notify }: { data: AdminData; notify: (s: string) => void }) {
  const router = useRouter();
  const [period, setPeriod] = useState("30");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [manual, setManual] = useState(false);
  const rows = saleRows(data);
  const from = periodStart(period);
  const shown = rows.filter((r) => (!from || r.date.slice(0, 10) >= from) && (status === "all" || (status === "collected" ? r.collected : status === "pending" ? !r.collected && r.status !== "cancelled" : r.status === "cancelled")) && `${r.title} ${r.source} ${r.detail ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  const valid = shown.filter((r) => r.status !== "cancelled");
  const gross = valid.reduce((n, r) => n + r.gross, 0), discount = valid.reduce((n, r) => n + r.discount, 0);
  const net = gross - discount, collected = valid.filter((r) => r.collected).reduce((n, r) => n + r.net, 0);
  const exportRows = () => downloadCSV(`klink-sales-${today()}.csv`, [["Date (UTC)", "Reference / product", "Channel", "Quantity", "Gross (USD)", "Discount (USD)", "Net (USD)", "Status"], ...shown.map((r) => [r.date, r.title, r.source, r.qty, r.gross / 100, r.discount / 100, r.net / 100, r.status])]);
  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="a-segment" role="group" aria-label="Sales period">{[["7", "7 days"], ["30", "30 days"], ["all", "All time"]].map(([k, v]) => <button key={k} aria-pressed={period === k} onClick={() => setPeriod(k)}>{v}</button>)}</div><div className="flex gap-2"><button onClick={exportRows} className="a-btn ghost"><Icon name="download" size={18} />Export CSV</button><button onClick={() => setManual(true)} className="a-btn yellow"><Icon name="plus" size={18} />Record sale</button></div></div>
    <dl className="a-stats mb-5"><div className="a-panel a-stat"><dt><Icon name="chart" size={18} />Gross sales</dt><dd>{money(gross)}</dd><small>Before discounts</small></div><div className="a-panel a-stat"><dt>Discounts</dt><dd>{money(discount)}</dd><small>Crew discounts</small></div><div className="a-panel a-stat"><dt>Net revenue</dt><dd>{money(net)}</dd><small>Excludes delivery and cancelled orders</small></div><div className="a-panel a-stat"><dt><Icon name="check" size={18} />Collected</dt><dd>{money(collected)}</dd><small>Delivered orders + manual sales</small></div></dl>
    <div className="a-panel mb-5 p-5"><div className="mb-3 flex items-center justify-between"><h2 className="a-heading">Revenue over time</h2><span className="a-note">USD · UTC</span></div><SalesChart rows={valid} period={period} /></div>
    <div className="a-panel overflow-hidden"><div className="flex flex-wrap items-center gap-3 border-b border-[#edf0f5] p-4"><label className="relative min-w-full flex-1 sm:min-w-0"><Icon name="search" size={18} className="pointer-events-none absolute left-3 top-3 text-[#637087]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sales…" aria-label="Search sales" className="a-field !pl-10" /></label><select className="a-field !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Sales status"><option value="all">All sales</option><option value="collected">Collected</option><option value="pending">Pending</option><option value="cancelled">Cancelled</option></select></div>
      {shown.length ? <div className="a-scroll"><table className="a-table"><thead><tr><th>Sale / order</th><th>Date</th><th>Channel</th><th>Units</th><th>Net</th><th>Status</th></tr></thead><tbody>{shown.map((r) => <tr key={r.id}><td><div className="a-product"><Image src={r.image} alt="" width={90} height={90} /><div><span>{r.title}</span>{r.detail && <small>{r.detail}</small>}</div></div></td><td className="a-note">{dateLabel(r.date)}</td><td>{r.source}</td><td>{r.qty}</td><td className="font-bold">{money(r.net)}</td><td><Badge status={r.status} /></td></tr>)}</tbody></table></div> : <Empty title="No sales in this view" icon="chart">Your online orders and manually recorded sales will appear here. Cancelled orders are kept in order history but excluded from revenue.</Empty>}
    </div>
    <Modal open={manual} title="Record a sale" close={() => setManual(false)}><SaleForm products={data.products} saved={(s) => { notify(s); setManual(false); router.refresh(); }} /></Modal>
  </>;
}
