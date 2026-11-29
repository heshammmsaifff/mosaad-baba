import { createServerClient } from "@supabase/ssr";
import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { toLocale } from "@/i18n/config";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ market: string; locale: string }> },
) {
  const locale = toLocale((await params).locale);
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next") ?? `/${locale}`;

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

  if (token_hash && type) {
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

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });

    if (!error) {
      return response;
    }
    return createErrorRedirect(error.message);
  }

  return createErrorRedirect("No token hash or type");
}
