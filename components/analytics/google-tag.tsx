import Script from "next/script";
import { ADS_ID, GA_ID } from "@/lib/gtag";
import { IS_LIVE_HOST_JS } from "@/lib/live-host";

/** Loads the Google tag on the live site. Renders nothing until an id is set. */
export function GoogleTag() {
  const ids = [GA_ID, ADS_ID].filter((id) => /^(G|AW)-[A-Z0-9]+$/i.test(id));
  if (!ids.length) return null;

  // GA4 records in-app page changes by itself (Enhanced measurement).
  return (
    <Script
      id="google-tag"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `
          if (${IS_LIVE_HOST_JS}) {
            window.dataLayer = window.dataLayer || [];
            window.gtag = function(){ window.dataLayer.push(arguments); };
            window.gtag('js', new Date());
            ${ids.map((id) => `window.gtag('config', '${id}');`).join("\n            ")}
            var s = document.createElement('script');
            s.async = true;
            s.src = 'https://www.googletagmanager.com/gtag/js?id=${ids[0]}';
            document.head.appendChild(s);
          }
        `,
      }}
    />
  );
}
