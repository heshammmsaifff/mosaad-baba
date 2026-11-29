import { redirect } from "next/navigation";
import Link from "@/components/market/market-link";
import { Suspense } from "react";
import { LayoutDashboard } from "lucide-react";
import { getSessionUser, canAccessDashboard, isStaff } from "@/lib/auth";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { getMyOrders } from "@/lib/catalog";
import { ProfileInfo } from "@/components/profile-info";
import { MyOrders } from "@/components/my-orders";
import { LogoutButton } from "@/components/logout-button";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { toLocale, type Locale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function ProtectedPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);

  return (
    <div className="w-full flex-1">
      <Suspense fallback={<p className="text-sm text-brand-text/60">…</p>}>
        <ProfilePanel locale={locale} dict={dict} />
      </Suspense>
    </div>
  );
}

async function ProfilePanel({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/auth/login`);

  const orders = await getMyOrders();
  const displayName = user.fullName?.trim() || user.email || "";
  const initial = (displayName || "?").charAt(0).toUpperCase();

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Account summary */}
      <aside className="flex flex-col gap-5 rounded-sharp border border-brand-secondary/15 bg-white p-6 lg:sticky lg:top-6 lg:self-start">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-sharp bg-brand-primary text-3xl font-bold text-brand-bg">
            {initial}
          </span>
          <div>
            <p className="font-bold text-brand-text">{displayName}</p>
            <p className="text-xs text-brand-text/50">{user.email}</p>
          </div>
          {user.role !== "user" && (
            <span className="rounded-sharp bg-brand-secondary/10 px-3 py-1 font-mono text-xs text-brand-secondary">
              {dict.profile.roles[user.role]}
            </span>
          )}
          {user.role === "seller" && user.sellerStatus !== "approved" && (
            <span
              className={`rounded-sharp px-3 py-1 text-xs font-semibold ${
                user.sellerStatus === "rejected"
                  ? "bg-red-500/10 text-red-700"
                  : "bg-brand-alert/20 text-brand-text/70"
              }`}
            >
              {user.sellerStatus === "rejected"
                ? dict.profile.sellerRejected
                : dict.profile.sellerPending}
            </span>
          )}
        </div>

        {canAccessDashboard(user) && (
          <Link
            href={`/${locale}/dashboard`}
            className="inline-flex items-center justify-center gap-2 rounded-sharp bg-brand-primary px-5 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
          >
            <LayoutDashboard size={16} />
            {dict.profile.goDashboard}
          </Link>
        )}

        <hr className="border-brand-secondary/15" />
        <LogoutButton
          locale={locale}
          label={dict.auth.logout}
          variant="outline"
          className="w-full text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
        />
        {!isStaff(user.role) && <DeleteAccountButton locale={locale} />}
      </aside>

      {/* Content */}
      <div className="flex flex-col gap-6 lg:col-span-2">
        <section className="rounded-sharp border border-brand-secondary/15 bg-white p-6">
          <h2 className="mb-5 font-arabic text-xl font-bold text-brand-text">
            {dict.auth.profileForm.title}
          </h2>
          <ProfileInfo
            userId={user.id}
            dict={dict.auth.profileForm}
            initial={{
              fullName: user.fullName ?? "",
              phone: user.phone ?? "",
              city: user.city ?? "",
            }}
            editLabel={dict.dashboard.edit}
            cancelLabel={dict.dashboard.cancel}
          />
        </section>

        <section className="rounded-sharp border border-brand-secondary/15 bg-white p-6">
          <h2 className="mb-5 font-arabic text-xl font-bold text-brand-text">
            {dict.orders.myOrders}
          </h2>
          <MyOrders
            orders={orders}
            locale={locale}
            dict={dict.orders}
            currency={dict.product.currency}
            browseHref={`/${locale}/shop`}
          />
        </section>
      </div>
    </div>
  );
}
