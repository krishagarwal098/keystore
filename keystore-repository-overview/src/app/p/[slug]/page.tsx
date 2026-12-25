import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Buy } from "@/components/buy";
import { Gallery } from "@/components/gallery";
import { ProductActions } from "@/components/product-actions";
import { Rack } from "@/components/shop";
import { getProductDetail } from "@/lib/media";
import { getProducts } from "@/lib/catalog";
import { CATEGORIES, CREW_DISCOUNT, CREW_SIZE, FREE_SHIPPING_CENTS, SHIPPING_CENTS, inkOn, money } from "@/lib/shop";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getProductDetail(slug);
  if (!found) return {};
  const { product: p, media } = found;
  const images = media.filter((m) => m.kind === "image").map((m) => m.url);
  return {
    title: p.name,
    description: p.description,
    openGraph: { images: images.slice(0, 4) },
    twitter: { card: "summary_large_image", images: images.slice(0, 1) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const found = await getProductDetail(slug);
  if (!found) notFound();
  const { product: p, media } = found;
  const others = (await getProducts()).filter((x) => x.id !== p.id);
  const mates = [...others.filter((x) => x.category !== p.category).slice(0, 2), ...others.filter((x) => x.category === p.category)].slice(0, 4);
  return (
    <main>
      <section style={{ background: p.accent, color: inkOn(p.accent) }} className="overflow-hidden">
        <div className="rail" />
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 px-5 pt-5 text-sm font-bold sm:px-10"><Link href="/" className="underline underline-offset-4">Shop</Link><span aria-hidden>/</span><span>{CATEGORIES[p.category as keyof typeof CATEGORIES] ?? p.category}</span><span aria-hidden>/</span><span aria-current="page">{p.name}</span></nav>
        <div className="grid gap-8 px-5 py-8 sm:px-10 lg:grid-cols-[1.1fr_1fr] lg:gap-12 lg:py-12">
          <div data-product className="min-w-0"><Gallery media={media} name={p.name} accent={p.accent} /></div>
          <div className="flex flex-col justify-center gap-5">
            <div className="flex flex-wrap items-center gap-2"><span className="rounded bg-ink px-2.5 py-1 text-xs font-black uppercase tracking-wider text-white">{CATEGORIES[p.category as keyof typeof CATEGORIES] ?? p.category}</span><span className="rounded bg-white/70 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-ink">{p.stock > 0 ? `${p.stock} in stock` : "Sold out"}</span></div>
            <h1 className="display text-[clamp(4rem,9vw,8.5rem)]">{p.name}</h1>
            <p className="text-xl font-bold sm:text-2xl">{p.tagline}</p>
            <p className="max-w-[52ch] text-lg leading-relaxed">{p.description}</p>
            <p className="text-5xl font-black tabular-nums">{money(p.priceCents)}</p>
            <ProductActions product={p} />
            <dl className="grid gap-3 border-t-2 border-current/20 pt-5 text-base sm:grid-cols-2">
              <div><dt className="font-black uppercase tracking-wide text-sm">Delivery</dt><dd>Free over {money(FREE_SHIPPING_CENTS)}, otherwise {money(SHIPPING_CENTS)}. Pay on delivery.</dd></div>
              <div><dt className="font-black uppercase tracking-wide text-sm">Crew discount</dt><dd>{Math.round(CREW_DISCOUNT * 100)}% off charms when you buy {CREW_SIZE} or more.</dd></div>
              <div><dt className="font-black uppercase tracking-wide text-sm">Photos & video</dt><dd>{media.filter((m) => m.kind === "image").length} {media.filter((m) => m.kind === "image").length === 1 ? "photo" : "photos"}{media.some((m) => m.kind === "video") ? ` · ${media.filter((m) => m.kind === "video").length} video${media.filter((m) => m.kind === "video").length === 1 ? "" : "s"}` : ""}</dd></div>
              <div><dt className="font-black uppercase tracking-wide text-sm">Availability</dt><dd>{p.stock > 0 ? "Available now" : "Sold out"}</dd></div>
            </dl>
          </div>
        </div>
      </section>
      {mates.length > 0 && <section className="pt-12 sm:pt-16"><h2 className="display px-3 pb-8 text-[clamp(3rem,7vw,6rem)] sm:px-6 sm:pb-10">Hangs well with</h2><Rack items={mates} /></section>}
    </main>
  );
}
