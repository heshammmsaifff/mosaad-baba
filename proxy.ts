import { updateSession } from "@/lib/supabase/proxy";
import { defaultLocale, locales } from "@/i18n/config";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Ensure every route is locale-prefixed (default locale: /ar).
  const hasLocale = locales.some(
    (l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`),
  );
  if (!hasLocale) {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(url);
  }

  // Auth callback and confirm routes manage their own cookies via
  // exchangeCodeForSession / verifyOtp. Running updateSession here would
  // race against those route handlers and clear the session cookies they set.
  const isAuthExchange = locales.some(
    (l) =>
      pathname.startsWith(`/${l}/auth/callback`) ||
      pathname.startsWith(`/${l}/auth/confirm`),
  );
  if (isAuthExchange) {
    return NextResponse.next({ request });
  }

  // Keep the Supabase auth session fresh.
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets, image files, crawler
     * files and the Next.js internals. Locale prefixing is handled above.
     *
     * sitemap.xml / robots.txt / the icon files are hit constantly by crawlers
     * and never need a locale prefix or a session, so keeping them out of the
     * matcher avoids waking a function for them at all.
     */
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|json|webmanifest|woff|woff2|ttf|mp4)$).*)",
  ],
};
