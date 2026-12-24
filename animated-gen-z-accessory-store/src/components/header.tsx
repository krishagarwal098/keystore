"use client";

import Link from "next/link";
import { useState } from "react";
import { setSound } from "@/lib/sound";
import { useBag } from "./bag";

export function Header() {
  const { count, open } = useBag();
  const [sound, set] = useState(false);
  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-1 bg-ink px-3 text-white sm:gap-3 sm:px-6">
      <Link href="/" className="mr-auto text-2xl font-black uppercase tracking-tight font-stretch-[125%] sm:text-3xl">Klink</Link>
      <nav className="flex font-semibold" aria-label="Main">
        <Link href="/#shop" className="px-2 py-3 hover:text-sun sm:px-3">Shop</Link>
        <Link href="/#crew" className="whitespace-nowrap px-2 py-3 hover:text-sun sm:px-3">
          <span className="sm:hidden">Build</span><span className="max-sm:hidden">Build a crew</span>
        </Link>
      </nav>
      <Link href="/admin" className="hidden px-3 py-3 font-semibold hover:text-sun sm:block">Admin</Link>
      <button
        aria-pressed={sound}
        aria-label="Sound effects"
        title={sound ? "Sound on" : "Sound off"}
        onClick={() => { setSound(!sound); set(!sound); }}
        className="grid size-11 place-items-center hover:text-sun"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
          {sound ? <path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9.5 5 5m0-5-5 5" />}
        </svg>
      </button>
      <button id="bag-button" onClick={open} className="btn !min-h-11 bg-sun !px-4 text-ink" aria-label={`Open bag, ${count} ${count === 1 ? "item" : "items"}`}>
        Bag <span key={count} className="bump inline-block min-w-4 tabular-nums">{count}</span>
      </button>
    </header>
  );
}
