import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { dir, isLocale, locales, toLocale } from "@/i18n/config";
import { CartProvider } from "@/components/cart/cart-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { SocialLinksProvider } from "@/components/social/social-provider";
import { UserRoleProvider } from "@/components/auth/user-role-provider";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { PresenceHeartbeat } from "@/components/presence-heartbeat";
import { SplashScreen } from "@/components/splash-screen";
import { MetaPixel } from "@/components/analytics/meta-pixel";
import { GoogleTag } from "@/components/analytics/google-tag";
import { getDictionary } from "@/i18n/dictionaries";
import { getVisibleSocialLinksCached } from "@/lib/cached";
import "../../globals.css";

import { SITE_URL, localeAlternates, siteUrl } from "@/lib/seo";
import { isMarket, markets, type Market } from "@/lib/market";
import { MarketProvider } from "@/components/market/market-provider";
import { NativeBridge } from "@/components/native/native-bridge";
import { toMarket } from "@/lib/market";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: dict.metadata.title,
      template: `%s | ${locale === "ar" ? "مسعد بابا" : "Mosaad Baba"}`,
    },
    description: dict.metadata.description,
    keywords: dict.metadata.keywords,

    // ── Google Search Console + other webmaster tools verification ──
    verification: {
      google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
      yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION || undefined,
      other: {
        ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
          ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
          : {}),
      },
    },

    // ── Crawling directives ──
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large" as const,
      "max-snippet": -1,
      "max-video-preview": -1,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large" as const,
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },

    // ── Open Graph ──
    openGraph: {
      title: dict.metadata.title,
      description: dict.metadata.description,
      url: siteUrl(market, `/${locale}`),
      siteName: locale === "ar" ? "مسعد بابا" : "Mosaad Baba",
      images: [
        {
          url: `${SITE_URL}/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: locale === "ar" ? "مسعد بابا — متجر إلكتروني شامل" : "Mosaad Baba — Your All-in-One Online Store",
        },
      ],
      locale: `${locale}_${market === "sa" ? "SA" : locale === "ar" ? "EG" : "US"}`,
      type: "website",
    },

    // ── Twitter / X ──
    twitter: {
      card: "summary_large_image",
      title: dict.metadata.title,
      description: dict.metadata.description,
      images: [`${SITE_URL}/og-image.jpg`],
    },

    // ── Alternates (canonical + hreflang for the root layout) ──
    alternates: localeAlternates("", locale, market),
  };
}

const arabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  weight: ["400", "500", "600", "700"],
  subsets: ["arabic", "latin"],
  display: "swap",
});

const mono = IBM_Plex_Mono({
  variable: "--font-english",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
});

export function generateStaticParams() {
  return markets.flatMap((market) => locales.map((locale) => ({ market, locale })));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ market: string; locale: string }>;
}>) {
  const { market: rawMarket, locale } = await params;
  if (!isLocale(locale) || !isMarket(rawMarket)) notFound();
  const market: Market = rawMarket;

  const [dict, socialLinks] = await Promise.all([
    getDictionary(locale, market),
    getVisibleSocialLinksCached(),
  ]);

  // Floating button number comes from the admin-managed social links system.
  const whatsappNumber =
    socialLinks.find((l) => l.platform === "whatsapp")?.value ?? "";

  return (
    <html
      lang={locale}
      dir={dir(locale)}
      suppressHydrationWarning
      className={`${arabic.variable} ${mono.variable}`}
    >
      <body className="font-arabic antialiased">
        {/* ── Structured data for Google Search Console / rich results ── */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": `${SITE_URL}/#website`,
                  url: SITE_URL,
                  name: locale === "ar" ? "مسعد بابا" : "Mosaad Baba",
                  description: dict.metadata.description,
                  inLanguage: [`${locale}-${market === "sa" ? "SA" : locale === "ar" ? "EG" : "US"}`],
                  potentialAction: {
                    "@type": "SearchAction",
                    target: {
                      "@type": "EntryPoint",
                      urlTemplate: `${siteUrl(market, `/${locale}`)}/shop?q={search_term_string}`,
                    },
                    "query-input": "required name=search_term_string",
                  },
                },
                {
                  "@type": "Organization",
                  "@id": `${SITE_URL}/#organization`,
                  name: "Mosaad Baba",
                  alternateName: "مسعد بابا",
                  url: SITE_URL,
                  logo: {
                    "@type": "ImageObject",
                    url: `${SITE_URL}/logo-with-text.png`,
                    width: 220,
                    height: 180,
                  },
                  contactPoint: {
                    "@type": "ContactPoint",
                    contactType: "customer service",
                    availableLanguage: ["Arabic", "English"],
                  },
                },
              ],
            }),
          }}
        />
        <MetaPixel />
        <GoogleTag />
        <SplashScreen />
        <MarketProvider market={market}>
        <UserRoleProvider>
          <CartProvider>
            <WishlistProvider>
              <SocialLinksProvider links={socialLinks}>
                {children}
                <CartDrawer
                  locale={locale}
                  dict={dict.cart}
                  currency={dict.product.currency}
                />
                <WhatsAppButton
                  number={whatsappNumber}
                  text={
                    locale === "ar" ? "مرحبًا، محتاج مساعدة" : "Hi, I need some help"
                  }
                />
                <PresenceHeartbeat />
                <NativeBridge locale={locale} />
              </SocialLinksProvider>
            </WishlistProvider>
          </CartProvider>
        </UserRoleProvider>
        </MarketProvider>
      </body>
    </html>
  );
}
