import type { Metadata } from "next";
import { CheckoutForm } from "./form";

export const metadata: Metadata = { title: "Checkout" };
export default function CheckoutPage() {
  return <main className="px-4 py-10 sm:px-10 sm:py-14"><CheckoutForm /></main>;
}
