import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getOwner, isOwner, setupKeyRequired } from "@/lib/auth";
import { getAdminData } from "@/lib/admin-data";
import { storageInfo } from "@/lib/storage";
import { Dashboard } from "./dashboard";
import { PasswordForm } from "./forms";
import { Icon } from "./icons";
import { validTab } from "@/lib/admin-utils";
import "./admin.css";

export const metadata: Metadata = { title: "Admin panel", robots: { index: false, follow: false } };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  if (!(await isOwner())) {
    const exists = !!(await getOwner());
    return <main className="admin"><div className="a-login">
      <div className="a-login-art"><div aria-hidden className="rays absolute left-1/2 top-[38%]" /><div className="relative z-10"><span className="text-sm font-bold tracking-[.15em]">KLINK / ADMIN</span><h2 className="mt-5">Your store.<br />Your rules.</h2></div><Image src="/products/bear.webp" alt="Chrome Bear" width={464} height={800} className="left-[20%] top-[32%] h-[55%] w-auto -rotate-12" priority /><Image src="/products/heart.webp" alt="" width={739} height={800} className="right-[6%] top-[48%] h-[35%] w-auto rotate-12" priority /><p className="login-sub relative z-10 max-w-[35ch] text-lg font-semibold">Products, stock and sales. A little command centre for your crew.</p></div>
      <div className="mx-auto w-full max-w-md"><div className="mb-6 flex items-center gap-2 text-cobalt"><Icon name="box" size={22} /><strong>THE OWNER&apos;S ROOM</strong></div><h1 className="a-title !text-[clamp(36px,4vw,56px)]">{exists ? "Welcome back." : "Claim your shop."}</h1><p className="a-note mb-7 mt-4 !text-base">{exists ? "Log in to manage products, inventory and orders." : "Create a password to open your admin panel. This is a one-time setup; only you should know this password."}</p><PasswordForm key={String(exists)} mode={exists ? "login" : "setup"} needsKey={setupKeyRequired()} />{!exists && !setupKeyRequired() && <p className="a-message error mt-4" role="note">Security tip: set ADMIN_SETUP_KEY on your server so nobody else can claim this shop before you do.</p>}<div className="mt-6 flex items-start gap-3 rounded-lg border border-[#dce2ec] bg-white p-4"><Icon name="cloud" size={22} className="shrink-0 text-cobalt" /><p className="a-note">Free image storage is ready. Use Cloudinary when configured, or save photos in PostgreSQL without extra setup.</p></div><Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-cobalt">Back to the shop<Icon name="arrow" size={16} /></Link></div>
    </div></main>;
  }
  const data = await getAdminData();
  const { tab } = await searchParams;
  return <Dashboard data={data} initialTab={validTab(tab)} cloud={storageInfo().cloud} />;
}
