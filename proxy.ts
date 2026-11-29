import { updateSession } from "@/lib/supabase/proxy";
import { defaultLocale, locales } from "@/i18n/config";
import {
  MARKET_COOKIE,
  MARKET_HEADER,
  isMarket,
  marketForCountry,
  type Market,
} from "@/lib/market";
import { NextResponse, type NextRequest } from "next/server";

const YEAR = 60 * 60 * 24 * 365;
const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|bingpreview|lighthouse|embedly|whatsapp|telegram/i;

const isLocaleSeg = (seg: string | undefined) =>
  !!seg && (locales as readonly string[]).includes(seg);

function withMarketCookie(res: NextResponse, market: Market) {
  res.cookies.set(MARKET_COOKIE, market, { path: "/", maxAge: YEAR, sameSite: "lax" });
  return res;
}

/**
 * URLs:  /ar/...      Egypt (the original URLs, unchanged)
 *        /sa/ar/...   Saudi Arabia
 * Both are served from app/[market]/[locale]; Egypt is an internal rewrite.
 *
 * Which market a visitor gets:
 *  - An explicit /sa (or /eg) URL always wins and is remembered in a cookie.
 *  - Otherwise the cookie decides, so a Saudi shopper following a plain /ar
 *    link is sent to the /sa version of it.
 *  - First visit to the home page: Egypt for Egyptian IPs, Saudi for everyone
 *    else. Deep links stay Egyptian so shared/indexed URLs keep working, and
 *    crawlers always see Egypt on the plain URLs.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const segs = pathname.split("/");
  const first = segs[1];
  const explicit = isMarket(first) ? first : null;
  const rest = explicit ? `/${segs.slice(2).join("/")}`.replace(/\/$/, "") || "/" : pathname;
  const restSegs = rest.split("/");

  // Ensure every route is locale-prefixed (default locale: /ar).
  if (!isLocaleSeg(restSegs[1])) {
    const url = request.nextUrl.clone();
    url.pathname = `${explicit ? `/${explicit}` : ""}/${defaultLocale}${rest === "/" ? "" : rest}`;
    return NextResponse.redirect(url);
  }

  const cookie = request.cookies.get(MARKET_COOKIE)?.value;
  const saved = isMarket(cookie) ? cookie : null;

  // /eg/... is not a public URL: Egypt lives on the plain one.
  if (explicit === "eg") {
    const url = request.nextUrl.clone();
    url.pathname = rest;
    return withMarketCookie(NextResponse.redirect(url), "eg");
  }

  let market: Market;
  if (explicit === "sa") {
    market = "sa";
  } else if (saved) {
    market = saved;
  } else {
    const isHome = restSegs.length === 2;
    const isBot = BOT_UA.test(request.headers.get("user-agent") ?? "");
    market =
      isHome && !isBot
        ? marketForCountry(request.headers.get("x-vercel-ip-country"))
        : "eg";
  }

  // A plain URL for a Saudi visitor → its /sa equivalent. Only for page loads:
  // a form/action POST from a plain-URL tab belongs to Egypt, and redirecting
  // it would drop the submission.
  const isRead = request.method === "GET" || request.method === "HEAD";
  if (!isRead && !explicit) market = "eg";
  if (!explicit && market === "sa") {
    const url = request.nextUrl.clone();
    url.pathname = `/sa${pathname}`;
    url.search = search;
    return withMarketCookie(NextResponse.redirect(url), "sa");
  }

  const routePath = explicit ? pathname : `/eg${pathname}`;
  const respond = (req: NextRequest) => {
    const url = req.nextUrl.clone();
    url.pathname = routePath;
    // Server actions read the market of the page they were posted from here.
    const headers = new Headers(req.headers);
    headers.set(MARKET_HEADER, market);
    const res = explicit
      ? NextResponse.next({ request: { headers } })
      : NextResponse.rewrite(url, { request: { headers } });
    // Remember the choice made here (first home visit or an explicit /sa link).
    if (saved !== market && (explicit || restSegs.length === 2)) {
      withMarketCookie(res, market);
    }
    return res;
  };

  // Auth callback and confirm routes manage their own cookies via
  // exchangeCodeForSession / verifyOtp. Running updateSession here would
  // race against those route handlers and clear the session cookies they set.
  const isAuthExchange =
    rest.startsWith(`/${restSegs[1]}/auth/callback`) ||
    rest.startsWith(`/${restSegs[1]}/auth/confirm`);
  if (isAuthExchange) return respond(request);

  // Keep the Supabase auth session fresh.
  return await updateSession(request, respond);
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
    "/((?!api|\\.well-known|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|json|webmanifest|woff|woff2|ttf|mp4)$).*)",
  ],
};
