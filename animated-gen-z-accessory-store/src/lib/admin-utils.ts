import { ORDER_STATUSES } from "./shop";

export const TABS = ["overview", "products", "orders", "sales", "storage"] as const;
export type Tab = (typeof TABS)[number];
export const STATUS_LABEL: Record<string, string> = {
  new: "New", packed: "Packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};
export const statusLabel = (s: string) => STATUS_LABEL[s] ?? s;
export const statuses = ORDER_STATUSES;

export const dateLabel = (v: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(v));
export const shortDate = (v: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(v));
export const dayKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
export const today = () => dayKey(new Date());

export type SaleRow = {
  id: string;
  title: string;
  date: string;
  qty: number;
  gross: number;
  discount: number;
  net: number;
  status: string;
  source: string;
  image: string;
  collected: boolean;
  detail?: string;
};

export function periodStart(period: string) {
  if (period === "all") return "";
  const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (Number(period) || 30) + 1);
  return dayKey(d);
}

export function csv(rows: (string | number)[][]) {
  return "\uFEFF" + rows.map((r) => r.map((v) => {
    let s = String(v ?? "");
    if (typeof v === "string" && /^[=+@\-]/.test(s)) s = "'" + s;
    return `"${s.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
}

export function downloadCSV(name: string, rows: (string | number)[][]) {
  const blob = new Blob([csv(rows)], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function validTab(t: unknown): Tab { return TABS.includes(t as Tab) ? t as Tab : "overview"; }
