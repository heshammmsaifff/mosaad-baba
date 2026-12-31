/**
 * JS expression, for inline scripts, that is true only on the real store.
 * Tracking tags check it so localhost and preview deployments never send
 * events to the live Meta pixel or Google account.
 */
export const IS_LIVE_HOST_JS = "/^(www\\.)?mosaadbaba\\.com$/.test(location.hostname)";

/**
 * Runs `send` once a tracking function (window.fbq / window.gtag) exists.
 * On a direct visit React can fire an event before the tag's inline script has
 * run, and that event used to be lost. Gives up after 10 seconds, which is
 * also what happens wherever the tag is not loaded (localhost, previews).
 */
export function whenTagReady(name: "fbq" | "gtag", send: (fn: (...args: unknown[]) => void) => void) {
  if (typeof window === "undefined") return;
  const get = () => (window as unknown as Record<string, unknown>)[name];
  const startedAt = Date.now();
  const attempt = () => {
    const fn = get();
    if (typeof fn === "function") send(fn as (...args: unknown[]) => void);
    else if (Date.now() - startedAt < 10_000) setTimeout(attempt, 200);
  };
  attempt();
}
