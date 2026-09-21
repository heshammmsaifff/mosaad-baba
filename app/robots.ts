import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/*/dashboard",
          "/*/protected",
          "/*/checkout",
          "/*/cart",
          "/*/auth/",
          "/*/order-confirmation",
          "/api/",
        ],
      },
      {
        // Prevent aggressive crawlers from overloading ISR with
        // arbitrary query-string permutations (sort, price filters, etc.),
        // but keep specific bots separate so they still follow the allow list.
        userAgent: "Googlebot",
        allow: [
          "/*/shop",
          "/*/product/",
        ],
        disallow: [
          "/*/dashboard",
          "/*/protected",
          "/*/checkout",
          "/*/cart",
          "/*/auth/",
          "/*/order-confirmation",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
