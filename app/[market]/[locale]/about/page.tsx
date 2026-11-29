import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/market/market-link";
import { BadgeCheck, HandCoins, Headset, Truck } from "lucide-react";
import { SiteShell } from "@/components/site-shell";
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
    title: dict.about.title,
    description: dict.about.intro,
    alternates: localeAlternates("/about", locale, market),
  };
}

const VALUE_ICONS = [BadgeCheck, HandCoins, Headset, Truck];

export default async function AboutPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const t = dict.about;

  return (
    <SiteShell locale={locale} dict={dict}>
      <div className="flex-grow">
        {/* Hero */}
        <section className="border-b border-brand-secondary/15 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-16 text-center sm:py-20">
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-brand-primary">
              {t.kicker}
            </span>
            <h1 className="mt-4 font-arabic text-4xl font-bold sm:text-5xl">
              {t.title}
            </h1>
            <p className="mx-auto mt-5 max-w-xl leading-relaxed text-brand-text/65">
              {t.intro}
            </p>
          </div>
        </section>

        {/* Story */}
        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-arabic text-3xl font-bold">{t.storyTitle}</h2>
            <p className="mt-5 leading-relaxed text-brand-text/75">{t.storyBody1}</p>
            <p className="mt-4 leading-relaxed text-brand-text/75">{t.storyBody2}</p>
          </div>
          <div className="relative flex items-center justify-center overflow-hidden rounded-sharp bg-brand-secondary p-12">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute -start-10 -top-10 h-48 w-48 rounded-full bg-brand-bg" />
              <div className="absolute -bottom-16 -end-10 h-64 w-64 rounded-full bg-brand-primary" />
            </div>
            <Image
              src="/logo-with-text.png"
              alt="Mosaad Baba"
              width={280}
              height={280}
              className="relative rounded-sharp object-contain"
            />
          </div>
        </section>

        {/* Values */}
        <section className="bg-white border-y border-brand-secondary/15">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className="text-center font-arabic text-3xl font-bold">
              {t.valuesTitle}
            </h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {t.values.map((v, i) => {
                const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
                return (
                  <div
                    key={v.title}
                    className="rounded-sharp border border-brand-secondary/15 bg-brand-bg p-6"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
                      <Icon size={22} />
                    </span>
                    <h3 className="mt-4 font-bold">{v.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-brand-text/65">
                      {v.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-5 py-16">
          <div className="rounded-sharp bg-brand-secondary px-8 py-12 text-center text-brand-bg">
            <h2 className="font-arabic text-3xl font-bold">{t.ctaTitle}</h2>
            <p className="mx-auto mt-3 max-w-md text-brand-bg/75">{t.ctaBody}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                href={`/${locale}/shop`}
                className="rounded-sharp bg-brand-primary px-7 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-primary/90"
              >
                {t.ctaShop}
              </Link>
              <Link
                href={`/${locale}/contact`}
                className="rounded-sharp border border-brand-bg/40 px-7 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-bg hover:text-brand-secondary"
              >
                {t.ctaContact}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
