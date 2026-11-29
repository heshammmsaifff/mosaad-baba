import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { toLocale } from "@/i18n/config";

/**
 * OAuth (Google/Facebook/Apple) redirect target. Exchanges the returned code
 * for a session (sets cookies on response), then forwards to `next`.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ market: string; locale: string }> },
) {
  const locale = toLocale((await params).locale);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? `/${locale}/protected`;
  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const origin = request.nextUrl.origin;

  const targetPath = next.startsWith("/") ? next : `/${next}`;
  const redirectUrl = forwardedHost
    ? `${forwardedProto}://${forwardedHost}${targetPath}`
    : `${origin}${targetPath}`;

  const createErrorRedirect = (errorMsg: string) => {
    const errorPath = `/${locale}/auth/error?error=${encodeURIComponent(errorMsg)}`;
    const fullErrorUrl = forwardedHost
      ? `${forwardedProto}://${forwardedHost}${errorPath}`
      : `${origin}${errorPath}`;
    return NextResponse.redirect(fullErrorUrl);
  };

  if (providerError) {
    return createErrorRedirect(providerError);
  }

  if (code) {
    const response = NextResponse.redirect(redirectUrl);
    response.headers.set("Cache-Control", "private, no-store");

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet, headers) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value),
            );
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );
            Object.entries(headers).forEach(([key, value]) =>
              response.headers.set(key, value),
            );
          },
        },
      },
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return response;
    }
    return createErrorRedirect(error.message);
  }

  return createErrorRedirect("No code provided");
}
