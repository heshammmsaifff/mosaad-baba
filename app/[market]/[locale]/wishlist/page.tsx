import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { WishlistView } from "@/components/wishlist/wishlist-view";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; content refreshes on-demand via cache tags

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  return {
    title: dict.wishlist.title,
    alternates: localeAlternates("/wishlist", locale, market),
    robots: { index: false },
  };
}

export default async function WishlistPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);

  return (
    <SiteShell locale={locale} dict={dict}>
      <div className="mx-auto w-full max-w-6xl flex-grow px-5 py-10">
        <h1 className="mb-8 font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
          {dict.wishlist.title}
        </h1>
        <WishlistView
          locale={locale}
          dict={dict.wishlist}
          productDict={dict.product}
        />
      </div>
    </SiteShell>
  );
}
