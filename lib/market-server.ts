import "server-only";
import { headers } from "next/headers";
import { MARKET_HEADER, toMarket, type Market } from "@/lib/market";

/**
 * Market of the page a server action was posted from (set by the proxy from
 * the URL, never from the cookie, so a stale tab cannot write to the other
 * market). Only for actions and route handlers: reading headers in a page
 * would make it dynamic.
 */
export async function requestMarket(): Promise<Market> {
  return toMarket((await headers()).get(MARKET_HEADER));
}
