import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, IBM_Plex_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { dir, isLocale, locales, toLocale } from "@/i18n/config";
import { CartProvider } from "@/components/cart/cart-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { getDictionary } from "@/i18n/dictionaries";
import { getSessionUser } from "@/lib/auth";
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

  const dict = await getDictionary(locale);
  const user = await getSessionUser();
  const isLoggedIn = !!user;

  return (
    <html
      lang={locale}
      dir={dir(locale)}
      suppressHydrationWarning
      className={`${arabic.variable} ${mono.variable}`}
    >
      <body className="font-arabic antialiased">
        <CartProvider>
          <WishlistProvider>
          {children}
          <CartDrawer
            locale={locale}
            dict={dict.cart}
            currency={dict.product.currency}
            isLoggedIn={isLoggedIn}
          />
          <WhatsAppButton
            text={
              locale === "ar" ? "مرحبًا، محتاج مساعدة" : "Hi, I need some help"
            }
          />
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
