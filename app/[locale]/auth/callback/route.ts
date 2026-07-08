import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";
import { toLocale } from "@/i18n/config";

/**
 * OAuth (Google/Facebook/Apple) redirect target. Exchanges the returned code
 * for a session (sets cookies), then forwards to `next`.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const locale = toLocale((await params).locale);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? `/${locale}/protected`;
  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (providerError) {
    redirect(`/${locale}/auth/error?error=${encodeURIComponent(providerError)}`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      redirect(`/${locale}/auth/error?error=${encodeURIComponent(error.message)}`);
    }
    redirect(next);
  }

  redirect(`/${locale}/auth/error?error=${encodeURIComponent("No code provided")}`);
}
