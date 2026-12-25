"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import type { AdminData, AdminOrder } from "@/lib/admin-data";
import { dateLabel, statusLabel, statuses } from "@/lib/admin-utils";
import { money } from "@/lib/shop";
import { setStatus, type Result } from "./actions";
import { Icon } from "./icons";
import { Badge, Empty, Message, Modal } from "./ui";

export function OrdersView({ data, notify }: { data: AdminData; notify: (s: string) => void }) {
  const [search, set] = useState("");
  const [status, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<number | null>(null);
  const selectedOrder = data.orders.find((o) => o.id === selected);
  const shown = data.orders.filter((o) => (status === "all" || o.status === status) && `${o.code} ${o.name} ${o.email} ${o.phone}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <div className="a-panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#edf0f5] p-4">
        <label className="relative min-w-full flex-1 sm:min-w-0"><Icon name="search" size={18} className="pointer-events-none absolute left-3 top-3 text-[#637087]" /><input value={search} onChange={(e) => set(e.target.value)} placeholder="Search order, name or email…" aria-label="Search orders" className="a-field !pl-10" /></label>
        <select value={status} onChange={(e) => setStatusFilter(e.target.value)} className="a-field !w-auto" aria-label="Order status filter"><option value="all">All statuses</option>{statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select>
      </div>
      {shown.length ? <div className="a-scroll"><table className="a-table"><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Details</th></tr></thead><tbody>{shown.map((o) => <tr key={o.id}>
        <td><button onClick={() => setSelected(o.id)} className="font-bold text-cobalt hover:underline">{o.code}</button><p className="a-note">{o.items.reduce((n, i) => n + i.qty, 0)} items</p></td>
        <td><strong>{o.name}</strong><p className="a-note">{o.email}</p></td><td className="a-muted">{dateLabel(o.createdAt)}</td><td className="font-bold tabular-nums">{money(o.totalCents)}</td><td><Badge status={o.status} /></td>
        <td><button className="a-btn ghost small" onClick={() => setSelected(o.id)}>View<Icon name="chevron" size={14} /></button></td>
      </tr>)}</tbody></table></div> : <Empty title={data.orders.length ? "No matching orders" : "Your first order is on its way"} icon="bag">{data.orders.length ? "Try a different search or status." : "Orders from checkout appear here automatically, with customer details, items and stock updates."}</Empty>}
      <div className="flex items-center justify-between border-t border-[#edf0f5] px-4 py-3 text-xs text-[#637087]"><span>{shown.length} orders</span><a href={`/api/admin/export?type=orders&status=${status}&q=${encodeURIComponent(search)}`} className="flex items-center gap-2 font-bold text-cobalt"><Icon name="download" size={16} />Export orders</a></div>
    </div>
    <Modal open={!!selectedOrder} title={selectedOrder ? `Order ${selectedOrder.code}` : "Order details"} close={() => setSelected(null)} drawer>
      {selectedOrder && <OrderDetails key={selectedOrder.id} order={selectedOrder} notify={notify} />}
    </Modal>
  </>;
}

function OrderDetails({ order: o, notify }: { order: AdminOrder; notify: (s: string) => void }) {
  const router = useRouter();
  const [r, action, busy] = useActionState(async (prev: Result, f: FormData) => { const x = await setStatus(prev, f); if (x?.ok) { notify(x.ok); router.refresh(); } return x; }, null);
  return <div className="space-y-6">
    <div className="flex justify-between"><span className="a-note">{dateLabel(o.createdAt)}</span><Badge status={o.status} /></div>
    <div className="space-y-2"><h3 className="font-bold">Customer</h3><p className="text-lg font-bold">{o.name}</p><a href={`mailto:${o.email}`} className="block text-cobalt underline">{o.email}</a><a href={`tel:${o.phone}`} className="block text-cobalt underline">{o.phone}</a></div>
    <div><h3 className="mb-2 font-bold">Delivery address</h3><p>{o.address}</p><p>{o.city}, {o.postal}</p><p>{o.country}</p></div>
    {o.note && <div className="rounded-md bg-[#fff1be] p-3"><strong>Customer note</strong><p>{o.note}</p></div>}
    <div><h3 className="mb-3 font-bold">Items</h3><ul className="divide-y divide-[#edf0f5]">{o.items.map((i) => <li key={i.id} className="flex items-center gap-3 py-3"><Image src={i.image} alt="" width={70} height={70} className="size-14 object-contain" /><div className="flex-1"><strong>{i.name}</strong><p className="a-note">{i.qty} × {money(i.priceCents)}</p></div><strong>{money(i.qty * i.priceCents)}</strong></li>)}</ul></div>
    <dl className="space-y-2 tabular-nums [&>div]:flex [&>div]:justify-between"><div><dt>Subtotal</dt><dd>{money(o.subtotalCents)}</dd></div>{o.discountCents > 0 && <div className="text-cobalt"><dt>Crew discount</dt><dd>−{money(o.discountCents)}</dd></div>}<div><dt>Delivery</dt><dd>{o.shippingCents ? money(o.shippingCents) : "Free"}</dd></div><div className="text-xl font-black"><dt>Total · cash on delivery</dt><dd>{money(o.totalCents)}</dd></div></dl>
    <form action={action} className="grid gap-3"><input type="hidden" name="id" value={o.id} /><label className="a-label">Order status<select key={o.status} name="status" defaultValue={o.status} className="a-field">{statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}</select></label><button disabled={busy} className="a-btn blue">{busy ? "Updating…" : "Update status"}</button><Message r={r} /></form>
    <p className="a-note">Cancelling returns items to stock. Mark delivered only once cash has been collected.</p>
    <Link href={`/order/${o.code}`} target="_blank" className="a-btn ghost w-full">Customer order page<Icon name="external" size={16} /></Link>
  </div>;
}
