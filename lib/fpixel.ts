import { whenTagReady } from "@/lib/live-host";

export const FB_PIXEL_ID =
  process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID || "1061801343001674";

declare global {
  interface Window {
    fbq: (...args: any[]) => void;
    _fbq: any;
  }
}

/**
 * Track page view.
 */
export const pageview = () => {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", "PageView");
  }
};

/**
 * Track custom or standard events (e.g. AddToCart, Purchase, ViewContent).
 * https://developers.facebook.com/docs/meta-pixel/reference
 */
export const event = (
  name: string,
  options: Record<string, any> = {},
  eventId?: string,
) => {
  whenTagReady("fbq", (fbq) => {
    if (eventId) fbq("track", name, options, { eventID: eventId });
    else fbq("track", name, options);
  });
};

/**
 * Advanced matching: give the pixel the customer's email/phone (the pixel
 * hashes them in the browser before sending). Call before the event.
 */
export const setUserData = (data: { em?: string | null; ph?: string | null }) => {
  const user: Record<string, string> = {};
  if (data.em) user.em = data.em;
  if (data.ph) user.ph = data.ph;
  if (Object.keys(user).length) whenTagReady("fbq", (fbq) => fbq("init", FB_PIXEL_ID, user));
};
