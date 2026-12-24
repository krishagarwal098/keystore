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

const local = (slug: string) => `/products/${slug}.webp`;
const isStarter = (p: { slug: string; image: string }) => p.image === local(p.slug);

export const getProductMedia = cache(async (productId: number): Promise<ProductMedia[]> => {
  const rows = await db.select().from(productMedia).where(eq(productMedia.productId, productId)).orderBy(asc(productMedia.sortOrder), asc(productMedia.id));
  return rows.map((r) => ({ ...r, kind: r.kind === "video" ? "video" as const : "image" as const }));
});

/** Every product gets a gallery. Starter products use the other catalogue photos as detail views. */
export const getProductDetail = cache(async (slug: string) => {
  const [p] = await db.select().from(products).where(eq(products.slug, slug));
  if (!p || !p.active) return null;
  const media = await getProductMedia(p.id);
  const gallery: ProductMedia[] = [
    { id: -1, kind: "image", url: p.image, poster: "", caption: "Main view", sortOrder: -1 },
    ...media,
  ];
  if (isStarter(p)) {
    // Detail views of the same product photo, plus its own demo video.
    gallery.push(
      { id: -10, kind: "image", url: p.image, poster: "", caption: "Close-up", sortOrder: 10, zoom: 2.1, focus: "50% 38%" },
      { id: -11, kind: "image", url: p.image, poster: "", caption: "Detail", sortOrder: 11, zoom: 2.6, focus: "50% 62%" },
      { id: -99, kind: "video", url: `/videos/${p.slug}.webm`, poster: "", caption: "Product video", sortOrder: 99 },
    );
  }
  return { product: p, media: gallery };
});
