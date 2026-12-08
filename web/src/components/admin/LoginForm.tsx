"use client";
import { useActionState } from "react";
import { loginAction } from "@/app/[locale]/admin/actions";

export default function LoginForm({ locale, labels }: { locale: string; labels: { username: string; password: string; login: string; error: string; notConfigured: string } }) {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action} className="mt-5 grid gap-4">
      <input type="hidden" name="locale" value={locale} />
      <div><label htmlFor="u" className="label">{labels.username}</label><input id="u" name="username" className="input" autoComplete="username" required /></div>
      <div><label htmlFor="p" className="label">{labels.password}</label><input id="p" name="password" type="password" className="input" autoComplete="current-password" required /></div>
      {state?.error && <div className="text-sm text-bad" role="alert">{state.error === "not_configured" ? labels.notConfigured : labels.error}</div>}
      <button className="btn-primary" disabled={pending}>{labels.login}</button>
    </form>
  );
}
