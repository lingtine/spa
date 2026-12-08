import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { Link } from "@/i18n/navigation";
import { logoutAction } from "../actions";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { Suspense } from "react";

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const admin = await getAdmin();
  if (!admin) redirect(`/${locale}/admin/login`);
  const t = await getTranslations("admin");
  const nav = [
    { href: "/admin", label: t("dashboard") },
    { href: "/admin/bookings", label: t("bookings") },
    { href: "/admin/services", label: t("services") },
    { href: "/admin/settings", label: t("settings") },
    { href: "/admin/notifications", label: t("notifications") },
  ];
  return (
    <div className="flex min-h-full flex-col md:flex-row">
      <aside className="border-b border-line bg-jade-soft md:w-56 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-4 md:block">
          <Link href="/" className="font-display text-lg font-bold text-jade">{t("title")}</Link>
          <div className="md:mt-3"><Suspense><LocaleSwitcher /></Suspense></div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pb-4">
          {nav.map((n) => <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium hover:bg-paper">{n.label}</Link>)}
          <form action={logoutAction} className="md:mt-4"><input type="hidden" name="locale" value={locale} /><button className="whitespace-nowrap rounded-lg px-3 py-2 text-sm text-muted hover:bg-paper">{t("logout")}</button></form>
        </nav>
      </aside>
      <main className="flex-1 px-4 py-6 md:px-8">{children}</main>
    </div>
  );
}
