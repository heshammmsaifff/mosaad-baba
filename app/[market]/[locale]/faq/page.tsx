import type { Metadata } from "next";
import Link from "@/components/market/market-link";
import { ChevronDown, MessageCircleQuestion } from "lucide-react";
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
    title: dict.faq.title,
    description: dict.faq.subtitle,
    alternates: localeAlternates("/faq", locale, market),
  };
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const t = dict.faq;

  // FAQPage JSON-LD for rich results.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: t.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <SiteShell locale={locale} dict={dict}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mx-auto w-full max-w-3xl flex-grow px-5 py-16">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
            <MessageCircleQuestion size={24} />
          </span>
          <h1 className="mt-5 font-arabic text-4xl font-bold sm:text-5xl">
            {t.title}
          </h1>
          <p className="mt-4 text-brand-text/60">{t.subtitle}</p>
        </div>

        <div className="mt-12 flex flex-col gap-3">
          {t.items.map((item) => (
            <details
              key={item.q}
              className="group rounded-sharp border border-brand-secondary/15 bg-white open:border-brand-primary/40"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  size={18}
                  className="shrink-0 text-brand-secondary transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="border-t border-brand-secondary/10 px-5 py-4 text-sm leading-relaxed text-brand-text/75">
                {item.a}
              </p>
            </details>
          ))}
        </div>

        <div className="mt-12 rounded-sharp border border-brand-secondary/15 bg-white p-8 text-center">
          <h2 className="font-arabic text-xl font-bold">{t.moreTitle}</h2>
          <p className="mt-2 text-sm text-brand-text/60">{t.moreBody}</p>
          <Link
            href={`/${locale}/contact`}
            className="mt-5 inline-block rounded-sharp bg-brand-secondary px-6 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
          >
            {t.contactCta}
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
