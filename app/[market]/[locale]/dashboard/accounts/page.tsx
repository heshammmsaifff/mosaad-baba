import { redirect } from "next/navigation";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { getUsersAndEmployees } from "@/lib/sellers";
import { AccountsList } from "@/components/dashboard/accounts-list";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function AccountsAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const user = await getSessionUser();
  if (!isAdmin(user?.role)) redirect(`/${locale}/dashboard`);

  const accounts = await getUsersAndEmployees();
  const employeeCount = accounts.filter((a) => a.role === "employee").length;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageAccounts}
        </h1>
        <div className="rounded-sharp bg-brand-primary px-4 py-2 text-sm font-bold text-brand-bg">
          {employeeCount} {dict.dashboard.accountsAdmin.employee}
        </div>
      </div>

      {accounts.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.accountsAdmin.empty}</p>
      ) : (
        <AccountsList locale={locale} accounts={accounts} dict={dict.dashboard} />
      )}
    </div>
  );
}
