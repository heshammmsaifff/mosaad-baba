import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";

/**
 * Supabase writes its session into cookies named `sb-<project-ref>-auth-token`
 * (chunked as `...auth-token.0`, `.1` when large).
 */
function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
}

/**
 * `respond` builds the response for the request (a plain `next` by default, or
 * a rewrite to the market route). It is called again whenever Supabase updates
 * the session cookies, so the rewrite and the cookies always travel together.
 */
export async function updateSession(
  request: NextRequest,
  respond: (request: NextRequest) => NextResponse = (req) =>
    NextResponse.next({ request: req }),
) {
  let supabaseResponse = respond(request);

  // If the env vars are not set, skip proxy check. You can remove this
  // once you setup the project.
  if (!hasEnvVars) {
    return supabaseResponse;
  }

  // Anonymous visitor: there is no session to refresh, so skip the whole
  // Supabase client + getUser() network round-trip. This runs on every single
  // request, and storefront traffic is overwhelmingly logged-out, so doing it
  // unconditionally was the main Fluid Active CPU cost. Signed-in users are
  // unaffected — they always carry the cookie below.
  if (!hasSupabaseAuthCookie(request)) {
    return supabaseResponse;
  }

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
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
          const previousCookies = supabaseResponse.cookies.getAll();
          supabaseResponse = respond(request);
          previousCookies.forEach((cookie) =>
            supabaseResponse.cookies.set(cookie),
          );
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  // We only refresh the session here; page-level guards handle redirects
  // (they know the active /ar or /en locale prefix).
  await supabase.auth.getClaims();

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
