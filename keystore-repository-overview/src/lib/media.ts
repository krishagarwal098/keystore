import "server-only";
import { asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { productMedia, products } from "@/db/schema";

export type ProductMedia = {
  id: number;
  kind: "image" | "video";
  url: string;
  poster: string;
  caption: string;
  sortOrder: number;
  /** Optional close-up crop for detail views of the same photo. */
  zoom?: number;
  focus?: string;
};

export const getProductMedia = cache(async (productId: number): Promise<ProductMedia[]> => {
  const rows = await db.select().from(productMedia).where(eq(productMedia.productId, productId)).orderBy(asc(productMedia.sortOrder), asc(productMedia.id));
  return rows.map((r) => ({ ...r, kind: r.kind === "video" ? "video" as const : "image" as const }));
});

/** The main photo first, then any extra photos and videos the owner uploaded. */
export const getProductDetail = cache(async (slug: string) => {
  const [p] = await db.select().from(products).where(eq(products.slug, slug));
  if (!p || !p.active) return null;
  const media = await getProductMedia(p.id);
  const gallery: ProductMedia[] = [
    { id: -1, kind: "image", url: p.image, poster: "", caption: "Main view", sortOrder: -1 },
    ...media,
  ];
  return { product: p, media: gallery };
});
