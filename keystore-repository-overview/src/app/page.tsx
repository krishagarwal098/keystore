import { Crew } from "@/components/crew";
import { Hero } from "@/components/hero";
import { Shop } from "@/components/shop";
import { getProducts } from "@/lib/catalog";

export default async function HomePage() {
  const products = await getProducts();
  return (
    <main>
      <Hero />
      <Shop products={products} />
      <Crew products={products} />
    </main>
  );
}
