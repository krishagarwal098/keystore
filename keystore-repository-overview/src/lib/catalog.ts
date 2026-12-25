import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { products } from "@/db/schema";

const p = (
  slug: string, name: string, category: string, priceCents: number, stock: number,
  accent: string, tagline: string, description: string,
) => ({ slug, name, category, priceCents, stock, accent, tagline, description, image: `/products/${slug}.webp` });

const STARTER = [
  p("bear", "Chrome Bear", "charm", 1400, 40, "#e8231a", "Mirror-polished muscle.", "A puffed-up bear in liquid chrome. Catches every light in the room and has never once lost a staring contest."),
  p("heart", "Iron Heart", "charm", 1400, 40, "#ffc91f", "Soft shape, hard shell.", "Candy-red enamel with a riveted steel edge. For people who love loudly and drop their keys a lot."),
  p("bolt", "Gold Bolt", "charm", 1200, 40, "#2348f5", "Small charge, big flash.", "A thick, inflated lightning bolt with a gold finish. The one that makes a plain key ring look planned."),
  p("monster", "Gus", "charm", 1800, 25, "#ff6fae", "One eye. Zero chill.", "A palm-sized ball of lime fur with horns and a two-tooth grin. Clips to a bag and judges everybody behind you."),
  p("planet", "Orbit", "charm", 1600, 30, "#ffc91f", "Your own private planet.", "Swirled cobalt glass look with a gold ring around it. No two rooms light it the same way."),
  p("cassette", "Side B", "charm", 1200, 35, "#ff7a3d", "Rewind not included.", "A mini mixtape in teal and orange with real little screws. The label is blank, so write on it."),
  p("carabiner", "Big Clip", "carry", 1000, 50, "#7cc8ff", "Holds the whole crew.", "An oversized orange carabiner with a steel spring gate. Hang up to five charms, then clip it to a belt loop or bag."),
  p("strap", "Bead Strap", "carry", 1600, 30, "#ffffff", "Drop the drops.", "A chunky beaded wrist strap for your phone, with chrome stars between the colours. Loops through most phone cases."),
  p("rings", "Knuckle Set", "wear", 2800, 20, "#ff7a3d", "Three rings, one fist.", "A star signet, a blue dome and a molten band. Wear them stacked or split them between friends."),
  p("shades", "Red Visor", "wear", 3200, 18, "#7cc8ff", "Main character eyewear.", "A wraparound visor with a red-to-orange mirror lens and a gunmetal frame. Looks fast standing still."),
];

let seeded: Promise<unknown> | null = null;
/** Fills an empty shop with the starter line-up. Never touches an existing catalogue. */
function ensureSeeded() {
  seeded ??= (async () => {
    if (process.env.SKIP_STARTER_PRODUCTS === "1") return;
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(products);
    if (n === 0) await db.insert(products).values(STARTER).onConflictDoNothing();
  })().catch((e) => {
    seeded = null;
    throw e;
  });
  return seeded;
}

export const getProducts = cache(async () => {
  await ensureSeeded();
  return db
    .select({
      id: products.id, slug: products.slug, name: products.name, tagline: products.tagline,
      description: products.description, category: products.category, priceCents: products.priceCents,
      stock: products.stock, image: products.image, accent: products.accent,
    })
    .from(products)
    .where(eq(products.active, true))
    .orderBy(asc(products.id));
});

export async function getAllProducts() {
  await ensureSeeded();
  return db.select().from(products).orderBy(asc(products.id));
}
