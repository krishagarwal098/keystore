// Shared by server and client: types and the one set of pricing rules.
export const CATEGORIES = {
  charm: "Charms",
  carry: "Clips & straps",
  wear: "Wear",
} as const;
export type Category = keyof typeof CATEGORIES;

export const ORDER_STATUSES = ["new", "packed", "shipped", "delivered", "cancelled"] as const;

export type Product = {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
  image: string;
  accent: string;
};

export const CREW_SIZE = 3;
export const CREW_DISCOUNT = 0.15;
export const FREE_SHIPPING_CENTS = 4000;
export const SHIPPING_CENTS = 450;
export const MAX_QTY = 20;

export function priceCart(lines: { priceCents: number; qty: number; category: string }[]) {
  const subtotal = lines.reduce((n, l) => n + l.priceCents * l.qty, 0);
  const charms = lines.filter((l) => l.category === "charm");
  const charmCount = charms.reduce((n, l) => n + l.qty, 0);
  const discount =
    charmCount >= CREW_SIZE
      ? Math.round(charms.reduce((n, l) => n + l.priceCents * l.qty, 0) * CREW_DISCOUNT)
      : 0;
  const goods = subtotal - discount;
  const shipping = goods === 0 || goods >= FREE_SHIPPING_CENTS ? 0 : SHIPPING_CENTS;
  return { subtotal, discount, shipping, total: goods + shipping, charmCount };
}

const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (cents: number) => fmt.format(cents / 100);

/** Black or white, whichever reads better on the given hex colour. */
export function inkOn(hex: string) {
  const c = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  return l > 0.2 ? "#0c1020" : "#ffffff";
}
