import type { Metadata } from "next";
import { HeartHandshake } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
import { SafeImage } from "@/components/safe-image";
import { DonationMethodsList } from "@/components/donation/donation-methods-list";
import { DonationViewTracker } from "@/components/donation/donation-view-tracker";
import { getVisibleDonationMethods } from "@/lib/donation";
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
    title: dict.donation.page.title,
    description: dict.donation.page.subtitle,
    alternates: localeAlternates("/donate", locale, market),
  };
}

export default async function DonatePage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const t = dict.donation.page;
  const methods = await getVisibleDonationMethods();

  return (
    <SiteShell locale={locale} dict={dict}>
      {/* Counts one page view for the admin metric */}
      <DonationViewTracker />

      <div className="mx-auto w-full max-w-6xl flex-grow px-5 py-16">
        {/* Header */}
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
            <HeartHandshake size={28} />
          </span>
          <h1 className="mt-5 font-arabic text-4xl font-bold text-brand-text sm:text-5xl">
            {t.title}
          </h1>
          <p className="mt-4 text-brand-text/60">{t.subtitle}</p>
        </div>

        {/* Story + image */}
        <section className="mt-12 grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="relative aspect-[4/3] overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white">
            <SafeImage
              cldWidth={800}
              src="/donation.jpg"
              alt={t.imageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          </div>
          <div>
            <h2 className="font-arabic text-2xl font-bold text-brand-text sm:text-3xl">
              {t.storyTitle}
            </h2>
            <p className="mt-4 leading-relaxed text-brand-text/75">{t.storyBody1}</p>
            <p className="mt-4 leading-relaxed text-brand-text/75">{t.storyBody2}</p>
          </div>
        </section>

        {/* How to donate */}
        <section className="mt-16">
          <div className="rounded-sharp bg-brand-secondary px-6 py-8 text-center text-brand-bg sm:px-10">
            <h2 className="font-arabic text-2xl font-bold">{t.howTitle}</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-brand-bg/80">{t.howBody}</p>
          </div>

          <div className="mt-8">
            {methods.length === 0 ? (
              <p className="rounded-sharp border border-dashed border-brand-secondary/25 p-10 text-center text-sm text-brand-text/55">
                {t.empty}
              </p>
            ) : (
              <DonationMethodsList
                methods={methods}
                dict={{
                  walletsTitle: t.walletsTitle,
                  instapayTitle: t.instapayTitle,
                  copy: t.copy,
                  copied: t.copied,
                }}
              />
            )}
          </div>

          <p className="mt-8 text-center font-arabic text-lg font-bold text-brand-primary">
            {t.thanks}
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
