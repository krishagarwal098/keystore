import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { BagProvider } from "@/components/bag";
import { ShopChrome } from "@/components/chrome";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { getProducts } from "@/lib/catalog";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  const base = `${proto}://${host.split(",")[0].trim()}`;
  return {
  metadataBase: URL.canParse(base) ? new URL(base) : null,
  title: { default: "KLINK: keychains and accessories that team up", template: "%s | KLINK" },
  description: "Loud keychains, bag charms, clips and accessories. Build a crew of three charms and get 15% off.",
  };
}
export const viewport: Viewport = { themeColor: "#0c1020" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const products = await getProducts();
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col bg-steel font-sans text-ink antialiased">
        <BagProvider products={products}>
          <ShopChrome><Header /></ShopChrome>
          {children}
          <ShopChrome><Footer /></ShopChrome>
        </BagProvider>
      </body>
    </html>
  );
}
