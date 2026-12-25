import type { CSSProperties } from "react";

export type IconName = "grid" | "box" | "bag" | "chart" | "cloud" | "plus" | "search" | "arrow" | "download" | "close" | "edit" | "check" | "eye" | "hide" | "clock" | "external" | "logout" | "chevron" | "alert" | "upload" | "copy" | "truck" | "play" | "trash" | "move";
const paths: Record<IconName, React.ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/></>,
  box: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3 7 9 5 9-5M12 12v10M7.5 4.5l9 5V14"/></>,
  bag: <><path d="M4 8h16l1 13H3L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
  chart: <><path d="M4 3v18h17M8 16V11M13 16V6M18 16V9"/></>,
  cloud: <><path d="M6 18a5 5 0 0 1-1-9.9 7 7 0 0 1 13.5-1.6A5.8 5.8 0 0 1 18 18"/><path d="M12 21V11m-3 3 3-3 3 3"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  arrow: <path d="M4 12h16m-6-6 6 6-6 6"/>,
  download: <><path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/></>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  edit: <><path d="m15 4 5 5M4 20l5-1L20 8a3.5 3.5 0 0 0-5-5L4 14v6Z"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
  hide: <><path d="m3 3 18 18M9 5.5A12 12 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-4 4M6 6a22 22 0 0 0-4 6s3.5 7 10 7c1 0 2-.2 3-.6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  external: <><path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/></>,
  logout: <><path d="M9 3H3v18h6M9 12h12m-5-5 5 5-5 5"/></>,
  chevron: <path d="m8 4 8 8-8 8"/>,
  alert: <><path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v4m0 4h.01"/></>,
  upload: <><path d="M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5"/></>,
  copy: <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/></>,
  truck: <><path d="M3 5h11v12H3V5Zm11 4h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
  play: <><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/></>,
  trash: <><path d="M4 7h16M9 7V3h6v4M6 7l1 14h10l1-14M10 11v6M14 11v6"/></>,
  move: <><path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3M3 12l3 3M21 12l-3-3m3 3-3 3"/></>,
};
export function Icon({ name, size = 20, style, className = "" }: { name: IconName; size?: number; style?: CSSProperties; className?: string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={style} className={className}>{paths[name]}</svg>;
}
