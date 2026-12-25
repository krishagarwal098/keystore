"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Shop header and footer are for customers; the owner's admin area has its own navigation. */
export function ShopChrome({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/admin") ? null : <>{children}</>;
}
