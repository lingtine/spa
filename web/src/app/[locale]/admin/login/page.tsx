import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (await getAdmin()) redirect(`/${locale}/admin`);
  const t = await getTranslations("admin");
  return (
    <div className="flex min-h-full items-center justify-center px-4 py-16">
      <div className="card w-full max-w-sm p-6">
        <div className="font-display text-xl font-bold text-jade">{t("title")}</div>
        <LoginForm locale={locale} labels={{ username: t("username"), password: t("password"), login: t("login"), error: t("loginError"), notConfigured: t("loginNotConfigured") }} />
        {process.env.NODE_ENV !== "production" && <p className="mt-4 text-xs text-muted">Dev: admin / admin123 (xem .env)</p>}
      </div>
    </div>
  );
}
