import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const locale = toLocale((await params).locale);
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next") ?? `/${locale}`;

  if (token_hash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      return NextResponse.redirect(getRedirectUrl(request, next));
    } else {
      return NextResponse.redirect(
        getRedirectUrl(
          request,
          `/${locale}/auth/error?error=${encodeURIComponent(error?.message ?? "Invalid token")}`,
        ),
      );
    }
  }

  return NextResponse.redirect(
    getRedirectUrl(
      request,
      `/${locale}/auth/error?error=${encodeURIComponent("No token hash or type")}`,
    ),
  );
}

