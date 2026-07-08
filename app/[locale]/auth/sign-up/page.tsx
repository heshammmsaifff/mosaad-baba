import { SignUpForm } from "@/components/sign-up-form";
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
      <SignUpForm
        locale={locale}
        dict={dict.auth.signUp}
        social={dict.auth.social}
      />
    </div>
  );
}
