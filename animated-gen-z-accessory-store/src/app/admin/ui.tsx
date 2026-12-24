"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

export function Modal({ open, title, close, children, drawer = false }: { open: boolean; title: string; close: () => void; children: ReactNode; drawer?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal(); else ref.current?.close();
  }, [open]);
  return (
    <dialog ref={ref} className={`a-dialog ${drawer ? "a-drawer" : ""}`} aria-label={title} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="a-dialog-head"><h2 className="a-heading">{title}</h2><button className="a-icon" onClick={close} aria-label="Close"><Icon name="close" /></button></div>
      <div className="a-dialog-body">{children}</div>
    </dialog>
  );
}

export function Message({ r }: { r: { error?: string; ok?: string } | null }) {
  if (!r) return null;
  return <p role={r.error ? "alert" : "status"} className={`a-message ${r.error ? "error" : ""}`}>{r.error ?? r.ok}</p>;
}

export function Empty({ title, children, icon = "box" }: { title: string; children: ReactNode; icon?: "box" | "bag" | "chart" | "clock" | "play" }) {
  return <div className="a-empty"><span className="grid size-12 place-items-center rounded-full bg-[#eef2ff] text-cobalt"><Icon name={icon} size={24} /></span><strong>{title}</strong><p>{children}</p></div>;
}

export function Badge({ status }: { status: string }) {
  const color = ["live", "delivered", "paid"].includes(status) ? "green" : ["cancelled", "out"].includes(status) ? "red" : ["new", "low"].includes(status) ? "yellow" : ["packed", "shipped"].includes(status) ? "blue" : "gray";
  const text = status === "live" ? "Live" : status === "out" ? "Sold out" : status === "low" ? "Low stock" : status === "hidden" ? "Hidden" : status === "paid" ? "Collected" : status[0]?.toUpperCase() + status.slice(1);
  return <span className={`a-badge ${color}`}>{text}</span>;
}
