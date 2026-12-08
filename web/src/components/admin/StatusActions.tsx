"use client";
import { useState, useTransition } from "react";
import { setStatusAction } from "@/app/[locale]/admin/actions";

type Labels = { confirm: string; cancel: string; complete: string; noShow: string; sure: string; yes: string; no: string };

export default function StatusActions({ id, status, locale, labels }: { id: string; status: string; locale: string; labels: Labels }) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const run = (next: string) => start(async () => {
    const fd = new FormData(); fd.set("id", id); fd.set("status", next); fd.set("locale", locale);
    await setStatusAction(fd); setConfirming(false);
  });
  if (status === "COMPLETED" || status === "CANCELLED" || status === "NO_SHOW") return null;
  if (confirming) return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-bad">{labels.sure}</span>
      <button type="button" disabled={pending} onClick={() => run("CANCELLED")} className="btn-danger px-3 py-1 text-xs">{labels.yes}</button>
      <button type="button" onClick={() => setConfirming(false)} className="btn-ghost px-3 py-1 text-xs">{labels.no}</button>
    </div>
  );
  return (
    <div className="flex flex-wrap gap-1.5">
      {status === "PENDING" && <button type="button" disabled={pending} onClick={() => run("CONFIRMED")} className="btn-primary px-3 py-1 text-xs">{labels.confirm}</button>}
      {status === "CONFIRMED" && <button type="button" disabled={pending} onClick={() => run("COMPLETED")} className="btn-outline px-3 py-1 text-xs">{labels.complete}</button>}
      {status === "CONFIRMED" && <button type="button" disabled={pending} onClick={() => run("NO_SHOW")} className="btn-ghost px-3 py-1 text-xs">{labels.noShow}</button>}
      <button type="button" disabled={pending} onClick={() => setConfirming(true)} className="btn-ghost px-3 py-1 text-xs text-bad">{labels.cancel}</button>
    </div>
  );
}
