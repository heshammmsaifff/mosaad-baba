import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { toLocale } from "@/i18n/config";

function getRedirectUrl(request: NextRequest, targetPath: string): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const origin = request.nextUrl.origin;

  const cleanPath = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;

  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}${cleanPath}`;
  }
  return `${origin}${cleanPath}`;
}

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
    return NextResponse.redirect(
      getRedirectUrl(
        request,
        `/${locale}/auth/error?error=${encodeURIComponent(providerError)}`,
      ),
    );
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(getRedirectUrl(request, next));
    }
    return NextResponse.redirect(
      getRedirectUrl(
        request,
        `/${locale}/auth/error?error=${encodeURIComponent(error.message)}`,
      ),
    );
  }

  return NextResponse.redirect(
    getRedirectUrl(
      request,
      `/${locale}/auth/error?error=${encodeURIComponent("No code provided")}`,
    ),
  );
}

