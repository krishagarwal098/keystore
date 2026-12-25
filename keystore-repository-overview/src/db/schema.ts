import {
  boolean,
  check,
  customType,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  category: text("category").notNull(),
  priceCents: integer("price_cents").notNull(),
  stock: integer("stock").notNull().default(0),
  image: text("image").notNull(),
  accent: text("accent").notNull().default("#ffc91f"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  check("products_stock_nonneg", sql`${t.stock} >= 0`),
  check("products_price_positive", sql`${t.priceCents} > 0`),
  index("products_active_idx").on(t.active),
]);

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  postal: text("postal").notNull(),
  country: text("country").notNull(),
  note: text("note").notNull().default(""),
  subtotalCents: integer("subtotal_cents").notNull(),
  discountCents: integer("discount_cents").notNull(),
  shippingCents: integer("shipping_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
  status: text("status").notNull().default("new"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("orders_created_idx").on(t.createdAt),
  index("orders_status_idx").on(t.status),
]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id),
  name: text("name").notNull(),
  image: text("image").notNull(),
  priceCents: integer("price_cents").notNull(),
  qty: integer("qty").notNull(),
}, (t) => [
  index("order_items_order_idx").on(t.orderId),
  index("order_items_product_idx").on(t.productId),
  check("order_items_qty_positive", sql`${t.qty} > 0`),
]);

export const images = pgTable("images", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
});

// Single-row table (id = 1): the shop owner's credentials.
export const owner = pgTable("owner", {
  id: integer("id").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until"),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
}, (t) => [index("sessions_expires_idx").on(t.expiresAt)]);

/** Immutable history: inventory edits, checkout reservations and cancellations. */
export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id),
  kind: text("kind").notNull(),
  delta: integer("delta").notNull(),
  before: integer("before").notNull(),
  after: integer("after").notNull(),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("stock_movements_product_idx").on(t.productId, t.createdAt)]);

/** Sales made outside the website. Online sales are read from the order ledger. */
export const manualSales = pgTable("manual_sales", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id),
  name: text("name").notNull(),
  image: text("image").notNull(),
  qty: integer("qty").notNull(),
  priceCents: integer("price_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
  source: text("source").notNull().default("In store"),
  note: text("note").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("manual_sales_created_idx").on(t.createdAt),
  check("manual_sales_qty_positive", sql`${t.qty} > 0`),
]);

/** Gallery media for a product: extra photos and optional videos. */
export const productMedia = pgTable("product_media", {
  id: serial("id").primaryKey(),
  productId: integer("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  url: text("url").notNull(),
  poster: text("poster").notNull().default(""),
  caption: text("caption").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("product_media_product_idx").on(t.productId, t.sortOrder)]);
