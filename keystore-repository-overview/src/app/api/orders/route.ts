import { revalidatePath } from "next/cache";
import { randomInt } from "node:crypto";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products, stockMovements } from "@/db/schema";
import { clientIp, limited } from "@/lib/rate-limit";
import { MAX_QTY, priceCart } from "@/lib/shop";

const LIMITS = { name: 100, email: 200, phone: 40, address: 300, city: 100, postal: 20, country: 80 } as const;
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
class OrderError extends Error {}

export async function POST(req: Request) {
  if (limited(`order:${clientIp(req)}`, 6, 10 * 60_000)) {
    return Response.json({ error: "Too many orders from this connection. Please wait a few minutes and try again." }, { status: 429 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "Invalid request." }, { status: 413 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return Response.json({ error: "Invalid request." }, { status: 400 });

  const fields = {} as Record<keyof typeof LIMITS, string>;
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    const v = typeof body[key] === "string" ? body[key].trim() : "";
    if (!v || v.length > LIMITS[key]) {
      return Response.json({ error: `Check the ${key === "postal" ? "postal code" : key} field.` }, { status: 400 });
    }
    fields[key] = v;
  }
  if (!/^\S+@\S+\.\S+$/.test(fields.email)) {
    return Response.json({ error: "That email address doesn't look right." }, { status: 400 });
  }
  fields.email = fields.email.toLowerCase();
  if (!/^[+()\d\s.-]{6,40}$/.test(fields.phone)) {
    return Response.json({ error: "That phone number doesn't look right." }, { status: 400 });
  }
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";

  const wanted = new Map<number, number>();
  for (const i of Array.isArray(body.items) ? body.items.slice(0, 100) : []) {
    if (!Number.isInteger(i?.id) || !Number.isInteger(i?.qty) || i.id < 1 || i.id > 2147483647 || i.qty < 1 || i.qty > MAX_QTY) {
      return Response.json({ error: "Something in your bag isn't valid." }, { status: 400 });
    }
    if (wanted.has(i.id)) return Response.json({ error: "Duplicate items in bag. Refresh and try again." }, { status: 400 });
    wanted.set(i.id, i.qty);
  }
  if (!wanted.size) return Response.json({ error: "Your bag is empty." }, { status: 400 });

  try {
    const code = await db.transaction(async (tx) => {
      const rows = await tx.select().from(products)
        .where(inArray(products.id, [...wanted.keys()])).orderBy(asc(products.id)).for("update");
      if (rows.length !== wanted.size || rows.some((r) => !r.active)) {
        throw new OrderError("An item in your bag is no longer sold. Refresh the page and try again.");
      }
      const lines = rows.map((r) => ({ ...r, qty: wanted.get(r.id)! }));
      const short = lines.find((l) => l.stock < l.qty);
      if (short) {
        throw new OrderError(short.stock > 0 ? `Only ${short.stock} of ${short.name} left. Lower the quantity and try again.` : `${short.name} just sold out. Remove it to continue.`);
      }
      const t = priceCart(lines);
      if (typeof body.expectedTotal === "number" && body.expectedTotal !== t.total) {
        throw new OrderError("A price changed while you were shopping. Refresh the page to see the new total.");
      }
      const code = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
      const [order] = await tx.insert(orders).values({
        ...fields, note, code, subtotalCents: t.subtotal, discountCents: t.discount,
        shippingCents: t.shipping, totalCents: t.total,
      }).returning({ id: orders.id });
      await tx.insert(orderItems).values(lines.map((l) => ({
        orderId: order.id, productId: l.id, name: l.name, image: l.image, priceCents: l.priceCents, qty: l.qty,
      })));
      for (const l of lines) {
        await tx.update(products).set({ stock: sql`${products.stock} - ${l.qty}` }).where(eq(products.id, l.id));
        await tx.insert(stockMovements).values({ productId: l.id, kind: "sale", delta: -l.qty, before: l.stock, after: l.stock - l.qty, note: `Order ${code}` });
      }
      return code;
    });
    revalidatePath("/admin");
    revalidatePath("/", "layout");
    return Response.json({ code }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 409 });
    console.error(e);
    return Response.json({ error: "We couldn't place the order. Nothing was charged; please try again." }, { status: 500 });
  }
}
