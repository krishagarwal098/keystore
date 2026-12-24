import { db } from "@/db";
import { images } from "@/db/schema";
import { getExportData } from "@/lib/admin-data";
import { csv } from "@/lib/admin-utils";
import { isOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isOwner())) return Response.json({ error: "Owner login required." }, { status: 401 });
  const url = new URL(req.url), type = url.searchParams.get("type") ?? "products";
  const data = await getExportData();
  if (type === "backup") {
    const photos = (await db.select().from(images)).map((i) => ({ ...i, data: i.data.toString("base64") }));
    return new Response(JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), ...data, images: photos }, null, 2), { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="klink-backup-${new Date().toISOString().slice(0, 10)}.json"`, "Cache-Control": "private, no-store" } });
  }
  let rows: (string | number)[][];
  if (type === "products") rows = [["ID", "Name", "Category", "Price (USD)", "Stock", "Visible", "Image", "Slug"], ...data.products.map((p) => [p.id, p.name, p.category, p.priceCents / 100, p.stock, p.active ? "yes" : "no", p.image, p.slug])];
  else if (type === "orders") {
    const status = url.searchParams.get("status"), q = (url.searchParams.get("q") ?? "").toLowerCase();
    const filtered = data.orders.filter((o) => (!status || status === "all" || o.status === status) && `${o.code} ${o.name} ${o.email} ${o.phone}`.toLowerCase().includes(q));
    rows = [["Code", "Date (UTC)", "Customer", "Email", "Phone", "Address", "City", "Postal", "Country", "Items", "Total (USD)", "Status", "Note"], ...filtered.map((o) => [o.code, o.createdAt.toISOString(), o.name, o.email, o.phone, o.address, o.city, o.postal, o.country, data.items.filter((i) => i.orderId === o.id).map((i) => `${i.qty} x ${i.name}`).join("; "), o.totalCents / 100, o.status, o.note])];
  } else if (type === "media") rows = [["Product ID", "Kind", "URL", "Poster", "Caption", "Sort order"], ...data.media.map((m) => [m.productId, m.kind, m.url, m.poster, m.caption, m.sortOrder])];
  else if (type === "stock") rows = [["Date (UTC)", "Product ID", "Change", "Before", "After", "Type", "Note"], ...data.movements.map((m) => [m.createdAt.toISOString(), m.productId, m.delta, m.before, m.after, m.kind, m.note])];
  else return Response.json({ error: "Unknown export type." }, { status: 400 });
  return new Response(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="klink-${type}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" } });
}
