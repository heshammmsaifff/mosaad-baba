import { UpdatePasswordForm } from "@/components/update-password-form";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ code?: string }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);
  const { code } = await searchParams;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      redirect(`/${locale}/auth/update-password`);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <UpdatePasswordForm locale={locale} dict={dict.auth.updatePassword} />
    </div>
  );
}
