import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Hang } from "@/components/hang";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { money } from "@/lib/shop";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const STATUS: Record<string, string> = {
  new: "We have your order and will pack it next.",
  packed: "Packed and ready to go out.",
  shipped: "On its way to you.",
  delivered: "Delivered. Go hang it on something.",
  cancelled: "This order was cancelled.",
};

export default async function OrderPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9]{6,20}$/.test(code)) notFound();
  const [order] = await db.select().from(orders).where(eq(orders.code, code.toUpperCase()));
  if (!order) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  return (
    <main className="overflow-hidden bg-sun">
      <div className="rail" />
      <div className="-mt-1 flex h-72 justify-center gap-2 sm:gap-8">
        {items.slice(0, 5).map((i, n) => <Hang key={i.id} image={i.image} alt="" chain={[40, 80, 24, 64, 48][n]} size="clamp(3.8rem, 14vw, 11rem)" />)}
      </div>
      <div className="grid gap-10 px-5 pb-20 pt-6 sm:px-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <h1 className="display text-[clamp(4rem,11vw,10rem)]">{order.status === "cancelled" ? "Order cancelled" : "Crew assembled"}</h1>
          <p className="max-w-[44ch] text-xl font-semibold">{STATUS[order.status] ?? order.status}</p>
          <p className="max-w-[44ch] text-lg">Your order number is <strong>{order.code}</strong>. Bookmark this page to check on it any time.</p>
          <Link href="/#shop" className="btn bg-ink text-white">Keep shopping</Link>
        </div>
        <dl className="h-fit space-y-2 bg-white p-6 tabular-nums [&>div]:flex [&>div]:justify-between [&>div]:gap-4">
          {items.map((i) => <div key={i.id} className="text-lg font-bold"><dt>{i.qty} × {i.name}</dt><dd>{money(i.priceCents * i.qty)}</dd></div>)}
          {order.discountCents > 0 && <div className="pt-3 text-cobalt"><dt>Crew discount</dt><dd>−{money(order.discountCents)}</dd></div>}
          <div><dt>Delivery</dt><dd>{order.shippingCents ? money(order.shippingCents) : "Free"}</dd></div>
          <div className="text-2xl font-black"><dt>{order.status === "delivered" ? "Total" : "Pay on delivery"}</dt><dd>{money(order.totalCents)}</dd></div>
        </dl>
      </div>
    </main>
  );
}
