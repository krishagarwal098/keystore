import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-content-center justify-items-center gap-6 bg-sun p-6 text-center">
      <h1 className="display text-[clamp(4rem,14vw,12rem)]">Lost your keys?</h1>
      <p className="text-xl">This page isn&apos;t on the ring.</p>
      <Link href="/#shop" className="btn bg-ink text-white">Back to the shop</Link>
    </main>
  );
}
