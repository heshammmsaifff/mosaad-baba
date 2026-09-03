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
          "/*?*", // Block query string crawling (filters, search parameters, sorts) to prevent ISR cache explosion
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
