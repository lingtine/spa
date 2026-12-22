"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";

export default function ReviewForm({ code, token }: { code: string; token: string }) {
  const t = useTranslations("review");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return;
    setState("busy");
    try {
      const res = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, token, rating, comment }) });
      setState(res.ok || res.status === 409 ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") return <p className="card mt-6 p-5 text-sm" role="status">{t("thanks")}</p>;
  return (
    <form onSubmit={submit} className="card mt-6 grid gap-4 p-5">
      <div>
        <div id="rating-label" className="label">{t("rating")}</div>
        <div className="mt-1 flex gap-1" role="radiogroup" aria-labelledby="rating-label">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={t("stars", { n })} onClick={() => setRating(n)}
              className={`min-h-11 min-w-11 text-3xl leading-none transition ${n <= rating ? "text-amber-500" : "text-muted hover:text-amber-500"}`}>★</button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="comment" className="label">{t("comment")}</label>
        <textarea id="comment" className="input min-h-24" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("commentPh")} />
      </div>
      {state === "error" && <div className="text-sm text-bad" role="alert">{t("error")}</div>}
      <button className="btn-primary" disabled={!rating || state === "busy"}>{t("submit")}</button>
    </form>
  );
}
