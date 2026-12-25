"use server";

import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { manualSales, orderItems, orders, owner, productMedia, products, stockMovements } from "@/db/schema";
import { checkPassword, checkSetupKey, endSession, getOwner, hashPassword, isOwner, startSession } from "@/lib/auth";
import { discardImage, discardVideo, saveImage, saveVideo } from "@/lib/storage";
import { CATEGORIES, ORDER_STATUSES } from "@/lib/shop";

export type Result = { error?: string; ok?: string } | null;
const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);
const guard = async () => { if (!(await isOwner())) redirect("/admin"); };
const refresh = () => { revalidatePath("/", "layout"); revalidatePath("/admin"); };

export async function setup(_: Result, f: FormData): Promise<Result> {
  const pw = String(f.get("password") ?? "");
  if (pw.length < 10 || pw.length > 200) return { error: "Use 10–200 characters for your password." };
  if (!checkSetupKey(String(f.get("setupKey") ?? ""))) return { error: "That setup key is wrong. It's the ADMIN_SETUP_KEY value from your server settings." };
  const made = await db.insert(owner).values({ id: 1, passwordHash: hashPassword(pw) }).onConflictDoNothing().returning({ id: owner.id });
  if (!made.length) return { error: "This shop already has an owner. Refresh and log in." };
  await startSession(); redirect("/admin");
}

export async function login(_: Result, f: FormData): Promise<Result> {
  const row = await getOwner();
  if (!row) redirect("/admin");
  if (row.lockedUntil && row.lockedUntil > new Date()) return { error: "Too many tries. Wait 5 minutes and try again." };
  if (!checkPassword(String(f.get("password") ?? "").slice(0, 200), row.passwordHash)) {
    const [r] = await db.update(owner).set({ failedAttempts: sql`${owner.failedAttempts} + 1` }).where(eq(owner.id, 1)).returning();
    if (r.failedAttempts >= 6) await db.update(owner).set({ failedAttempts: 0, lockedUntil: new Date(Date.now() + 3e5) }).where(eq(owner.id, 1));
    return { error: "Wrong password. Please try again." };
  }
  await db.update(owner).set({ failedAttempts: 0, lockedUntil: null }).where(eq(owner.id, 1));
  await startSession(); redirect("/admin");
}

export async function logout() { await endSession(); redirect("/admin"); }

export async function setStatus(_: Result, f: FormData): Promise<Result> {
  await guard();
  const id = Number(f.get("id")), status = String(f.get("status"));
  if (!Number.isInteger(id) || !(ORDER_STATUSES as readonly string[]).includes(status)) return { error: "Choose a valid status." };
  try {
    await db.transaction(async (tx) => {
      const [o] = await tx.select().from(orders).where(eq(orders.id, id)).for("update");
      if (!o) throw new Error("Order not found.");
      if (o.status === status) return;
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
      const dir = status === "cancelled" ? 1 : o.status === "cancelled" ? -1 : 0;
      if (dir) {
        const ids = items.map((i) => i.productId);
        const p = await tx.select().from(products).where(inArray(products.id, ids)).orderBy(asc(products.id)).for("update");
        for (const i of items) {
          const product = p.find((x) => x.id === i.productId)!;
          if (dir < 0 && product.stock < i.qty) throw new Error(`Not enough stock to reopen ${product.name}. Restock it first.`);
          if (dir < 0 && !product.active) throw new Error(`Show ${product.name} in the shop before reopening this order.`);
          await tx.update(products).set({ stock: sql`${products.stock} + ${dir * i.qty}` }).where(eq(products.id, i.productId));
          await tx.insert(stockMovements).values({ productId: i.productId, kind: dir > 0 ? "cancel" : "sale", delta: dir * i.qty, before: product.stock, after: product.stock + dir * i.qty, note: `Order ${o.code}: ${dir > 0 ? "cancelled" : "reopened"}` });
        }
      }
      await tx.update(orders).set({ status }).where(eq(orders.id, id));
    });
  } catch (e) { return { error: e instanceof Error ? e.message : "Couldn't update the order." }; }
  refresh();
  return { ok: `Order marked ${status}.` };
}

export async function saveProduct(_: Result, f: FormData): Promise<Result> {
  await guard();
  const id = Number(f.get("id")) || 0;
  const name = text(f, "name", 60), category = text(f, "category", 20), accent = text(f, "accent", 7);
  const price = Number(f.get("price")), stock = Number(f.get("stock"));
  if (!name) return { error: "Give the product a name." };
  if (!Object.hasOwn(CATEGORIES, category)) return { error: "Pick a category." };
  if (!Number.isFinite(price) || Math.round(price * 100) < 1 || Math.round(price * 100) > 9999999) return { error: "Enter a price between $0.01 and $99,999.99." };
  if (!Number.isInteger(stock) || stock < 0 || stock > 1e6) return { error: "Stock must be a whole number, 0 or more." };
  if (!/^#[0-9a-f]{6}$/i.test(accent)) return { error: "Pick a page colour." };
  const uploaded: string[] = [];
  let videoUrl: string | undefined;
  try {
    const files = f.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0);
    if (files.length > 8) throw new Error("Add up to 8 photos per product.");
    const savedPhotos: string[] = [];
    for (const file of files) { const url = await saveImage(file); uploaded.push(url); savedPhotos.push(url); }
    const video = f.get("video");
    if (video instanceof File && video.size) { videoUrl = await saveVideo(video); uploaded.push(videoUrl); }
    const image = savedPhotos[0];
    const values = { name, category, stock, accent, priceCents: Math.round(price * 100), tagline: text(f, "tagline", 80), description: text(f, "description", 1000), active: f.get("active") === "on" };
    await db.transaction(async (tx) => {
      if (id) {
        const [old] = await tx.select().from(products).where(eq(products.id, id)).for("update");
        if (!old) throw new Error("This product no longer exists.");
        const baseline = f.has("stockBaseline") ? Number(f.get("stockBaseline")) : old.stock;
        const stockChanged = stock !== baseline;
        if (stockChanged && old.stock !== baseline) throw new Error("Stock changed while you were editing. Close this form and reopen it before adjusting stock.");
        await tx.update(products).set({ ...values, stock: stockChanged ? stock : old.stock, ...(image && { image }) }).where(eq(products.id, id));
        const current = await tx.select().from(productMedia).where(eq(productMedia.productId, id)).orderBy(asc(productMedia.sortOrder));
        let nextSort = current.length ? Math.max(...current.map((m) => m.sortOrder)) + 1 : 0;
        // A new main photo replaces the old one. Keep the old photo in the gallery so nothing is lost.
        if (image && old.image !== image && !current.some((m) => m.url === old.image)) {
          await tx.insert(productMedia).values({ productId: id, kind: "image", url: old.image, caption: "Previous main photo", sortOrder: nextSort++ });
        }
        if (image) await tx.delete(productMedia).where(and(eq(productMedia.productId, id), eq(productMedia.url, image)));
        if (savedPhotos.length > 1) await tx.insert(productMedia).values(savedPhotos.slice(1).map((url, i) => ({ productId: id, kind: "image", url, caption: `Photo ${i + 2}`, sortOrder: nextSort + i })));
        if (videoUrl) await tx.insert(productMedia).values({ productId: id, kind: "video", url: videoUrl, caption: "Product video", sortOrder: nextSort + savedPhotos.length });
        if (stockChanged) await tx.insert(stockMovements).values({ productId: id, kind: "adjustment", delta: stock - old.stock, before: old.stock, after: stock, note: "Stock edited by owner" });
      } else {
        if (!image) throw new Error("Add at least one photo so shoppers can see your product.");
        const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item";
        const [p] = await tx.insert(products).values({ ...values, image, slug: `${base}-${randomUUID().slice(0, 6)}` }).returning();
        if (savedPhotos.length > 1) await tx.insert(productMedia).values(savedPhotos.slice(1).map((url, i) => ({ productId: p.id, kind: "image", url, caption: `Photo ${i + 2}`, sortOrder: i + 1 })));
        if (videoUrl) await tx.insert(productMedia).values({ productId: p.id, kind: "video", url: videoUrl, caption: "Product video", sortOrder: savedPhotos.length });
        await tx.insert(stockMovements).values({ productId: p.id, kind: "initial", delta: stock, before: 0, after: stock, note: "Opening stock" });
      }
    });
  } catch (e) { for (const url of uploaded) { if (url.includes("/video/upload/")) await discardVideo(url); else await discardImage(url); } return { error: e instanceof Error ? e.message : "Couldn't save the product. Please retry." }; }
  refresh();
  return { ok: id ? "Product saved." : `${name} added to your inventory.` };
}

export async function deleteMedia(_: Result, f: FormData): Promise<Result> {
  await guard();
  const id = Number(f.get("id"));
  if (!Number.isInteger(id)) return { error: "Choose a media item to remove." };
  const [m] = await db.select().from(productMedia).where(eq(productMedia.id, id));
  if (!m) return { error: "Media item not found." };
  const [p] = await db.select().from(products).where(eq(products.id, m.productId));
  if (p?.image === m.url) return { error: "The main photo can't be removed. Upload a replacement first." };
  await db.delete(productMedia).where(eq(productMedia.id, id));
  // Files that appear in past orders or sales stay, so order history keeps its pictures.
  const [used] = await db.select({ n: sql<number>`(select count(*) from order_items where image = ${m.url}) + (select count(*) from manual_sales where image = ${m.url}) + (select count(*) from products where image = ${m.url}) + (select count(*) from product_media where url = ${m.url})` }).from(sql`(select 1) t`);
  if (!Number(used?.n)) { if (m.kind === "video") await discardVideo(m.url); else await discardImage(m.url); }
  refresh();
  return { ok: "Media removed from the gallery." };
}

export async function toggleProduct(_: Result, f: FormData): Promise<Result> {
  await guard();
  const id = Number(f.get("id"));
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return { error: "Product not found." };
  await db.update(products).set({ active: !p.active }).where(eq(products.id, id));
  refresh();
  return { ok: `${p.name} is ${p.active ? "hidden from" : "live in"} the shop.` };
}

export async function recordSale(_: Result, f: FormData): Promise<Result> {
  await guard();
  const id = Number(f.get("productId")), qty = Number(f.get("qty")), price = Number(f.get("price"));
  const source = text(f, "source", 40), note = text(f, "note", 500), rawDate = text(f, "date", 10);
  const createdAt = new Date(`${rawDate}T12:00:00Z`);
  if (!Number.isInteger(qty) || qty < 1 || qty > 1e6) return { error: "Quantity must be a whole number above zero." };
  if (!Number.isFinite(price) || price <= 0 || price >= 100000) return { error: "Enter a sale price above $0." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || Number.isNaN(createdAt.getTime()) || createdAt.toISOString().slice(0, 10) !== rawDate) return { error: "Choose a valid sale date." };
  if (rawDate > new Date().toISOString().slice(0, 10)) return { error: "Sale date can't be in the future." };
  try {
    await db.transaction(async (tx) => {
      const [p] = await tx.select().from(products).where(eq(products.id, id)).for("update");
      if (!p) throw new Error("Choose a product.");
      if (p.stock < qty) throw new Error(`Only ${p.stock} left in stock. Add stock before recording this sale.`);
      const priceCents = Math.round(price * 100);
      await tx.insert(manualSales).values({ productId: id, name: p.name, image: p.image, qty, priceCents, totalCents: priceCents * qty, source: source || "In store", note, createdAt });
      await tx.update(products).set({ stock: sql`${products.stock} - ${qty}` }).where(eq(products.id, id));
      await tx.insert(stockMovements).values({ productId: id, kind: "manual_sale", delta: -qty, before: p.stock, after: p.stock - qty, note: `${qty} sold • ${source || "In store"}`, createdAt });
    });
  } catch (e) { return { error: e instanceof Error ? e.message : "Couldn't record the sale." }; }
  refresh();
  return { ok: "Sale recorded. Inventory updated." };
}
