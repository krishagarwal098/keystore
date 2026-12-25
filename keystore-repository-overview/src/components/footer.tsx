import Link from "next/link";
import { FREE_SHIPPING_CENTS, SHIPPING_CENTS, money } from "@/lib/shop";

export function Footer() {
  return (
    <footer className="mt-auto overflow-hidden bg-red text-white">
      <div className="flex flex-col justify-between gap-6 px-5 pt-10 sm:gap-8 sm:px-10 sm:pt-14 md:flex-row md:items-end">
        <p className="max-w-[34ch] text-lg font-semibold sm:text-xl">
          Delivery is {money(SHIPPING_CENTS)}, or free from {money(FREE_SHIPPING_CENTS)}. You pay when it lands in your hands.
        </p>
        <nav className="flex flex-wrap gap-x-6 text-lg font-semibold" aria-label="Footer">
          <Link href="/#shop" className="py-2 underline-offset-4 hover:underline">Shop</Link>
          <Link href="/#crew" className="py-2 underline-offset-4 hover:underline">Build a crew</Link>
          <Link href="/admin" className="py-2 underline-offset-4 hover:underline">Admin panel</Link>
        </nav>
      </div>
      <p aria-hidden className="stretch-in mt-6 -mb-[0.13em] origin-left whitespace-nowrap px-[2vw] text-[32vw] font-black uppercase leading-[0.85] tracking-[-0.03em] font-stretch-[125%]">Klink</p>
    </footer>
  );
}
