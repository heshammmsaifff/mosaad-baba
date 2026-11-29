import { LoginForm } from "@/components/login-form";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function Page({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);

  return (
    <div className="w-full max-w-sm">
      <LoginForm
        locale={locale}
        dict={dict.auth.login}
        social={dict.auth.social}
      />
    </div>
  );
}
