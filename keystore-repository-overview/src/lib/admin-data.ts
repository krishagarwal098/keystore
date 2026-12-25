import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { manualSales, orderItems, orders, productMedia, stockMovements } from "@/db/schema";
import { getAllProducts } from "./catalog";

export async function getAdminData() {
  const [products, orderRows, manual, movements, media] = await Promise.all([
    getAllProducts(),
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(manualSales).orderBy(desc(manualSales.createdAt)),
    db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt)),
    db.select().from(productMedia).orderBy(desc(productMedia.createdAt)),
  ]);
  const items = await db.select().from(orderItems).orderBy(desc(orderItems.id));
  return {
    products: products.map((p) => ({ ...p, createdAt: p.createdAt.toISOString() })),
    orders: orderRows.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      items: items.filter((i) => i.orderId === o.id),
    })),
    manual: manual.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() })),
    movements: movements.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
    media: media.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })),
  };
}

export async function getExportData() {
  const [p, o, m, h, media] = await Promise.all([
    getAllProducts(),
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(manualSales).orderBy(desc(manualSales.createdAt)),
    db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt)),
    db.select().from(productMedia).orderBy(desc(productMedia.createdAt)),
  ]);
  const items = await db.select({
    orderId: orderItems.orderId, productId: orderItems.productId, name: orderItems.name,
    qty: orderItems.qty, priceCents: orderItems.priceCents,
  }).from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id));
  return { products: p, orders: o, manual: m, movements: h, items, media };
}

export type AdminData = Awaited<ReturnType<typeof getAdminData>>;
export type AdminProduct = AdminData["products"][number];
export type AdminOrder = AdminData["orders"][number];
export type AdminSale = AdminData["manual"][number];
export type StockMovement = AdminData["movements"][number];
