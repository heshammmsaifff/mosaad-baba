import { LoginForm } from "@/components/login-form";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);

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
