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
import { getDictionary } from "@/i18n/dictionaries";
import { getVisibleSocialLinksCached } from "@/lib/cached";
import "../globals.css";

import { SITE_URL } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: dict.metadata.title,
      template: `%s | ${locale === "ar" ? "مسعد بابا" : "Mosaad Baba"}`,
    },
    description: dict.metadata.description,
    keywords: dict.metadata.keywords,
    openGraph: {
      title: dict.metadata.title,
      description: dict.metadata.description,
      url: `${SITE_URL}/${locale}`,
      siteName: locale === "ar" ? "مسعد بابا" : "Mosaad Baba",
      images: [
        {
          url: `${SITE_URL}/og-image.jpg`,
          width: 1200,
          height: 630,
          alt: locale === "ar" ? "مسعد بابا — أدوات وأجهزة منزلية" : "Mosaad Baba — Home Appliances & Kitchenware",
        },
      ],
      locale: locale === "ar" ? "ar_EG" : "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: dict.metadata.title,
      description: dict.metadata.description,
      images: [`${SITE_URL}/og-image.jpg`],
    },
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
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const [dict, socialLinks] = await Promise.all([
    getDictionary(locale),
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
        <MetaPixel />
        <SplashScreen />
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
              </SocialLinksProvider>
            </WishlistProvider>
          </CartProvider>
        </UserRoleProvider>
      </body>
    </html>
  );
}
