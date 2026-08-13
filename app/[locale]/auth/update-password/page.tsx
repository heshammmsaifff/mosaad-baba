import { UpdatePasswordForm } from "@/components/update-password-form";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    code?: string;
    token_hash?: string;
    type?: EmailOtpType;
  }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);
  const { code, token_hash, type } = await searchParams;

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      redirect(`/${locale}/auth/update-password`);
    } else {
      redirect(
        `/${locale}/auth/error?error=${encodeURIComponent(error.message)}`,
      );
    }
  }

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) {
      redirect(`/${locale}/auth/update-password`);
    } else {
      redirect(
        `/${locale}/auth/error?error=${encodeURIComponent(error.message)}`,
      );
    }
  }

  // Ensure an active session exists before showing update password form
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(
      `/${locale}/auth/forgot-password?error=${encodeURIComponent("No active session")}`,
    );
  }

  return (
    <div className="w-full max-w-sm">
      <UpdatePasswordForm locale={locale} dict={dict.auth.updatePassword} />
    </div>
  );
}

