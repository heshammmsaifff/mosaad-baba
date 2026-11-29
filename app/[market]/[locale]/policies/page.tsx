import type { Metadata } from "next";
import { RotateCcw, Truck, ShieldCheck, ScrollText } from "lucide-react";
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
    title: dict.policies.title,
    description: dict.policies.subtitle,
    alternates: localeAlternates("/policies", locale, market),
  };
}

export default async function PoliciesPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const t = dict.policies;

  const sections = [
    { id: "returns", Icon: RotateCcw, ...t.returns },
    { id: "shipping", Icon: Truck, ...t.shipping },
    { id: "privacy", Icon: ShieldCheck, ...t.privacy },
    { id: "terms", Icon: ScrollText, ...t.terms },
  ];

  return (
    <SiteShell locale={locale} dict={dict}>
      <div className="mx-auto w-full max-w-6xl flex-grow px-5 py-16">
        <div className="text-center">
          <h1 className="font-arabic text-4xl font-bold sm:text-5xl">{t.title}</h1>
          <p className="mt-4 text-brand-text/60">{t.subtitle}</p>
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          {/* In-page nav */}
          <nav className="lg:col-span-3">
            <ul className="flex flex-wrap gap-2 lg:sticky lg:top-24 lg:flex-col">
              {sections.map(({ id, title, Icon }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="flex items-center gap-2.5 rounded-sharp border border-brand-secondary/20 bg-white px-4 py-2.5 text-sm font-medium transition-colors hover:border-brand-primary hover:text-brand-primary"
                  >
                    <Icon size={16} className="text-brand-secondary" />
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Sections */}
          <div className="flex flex-col gap-8 lg:col-span-9">
            {sections.map(({ id, title, body, Icon }) => (
              <section
                key={id}
                id={id}
                className="scroll-mt-24 rounded-sharp border border-brand-secondary/15 bg-white p-8"
              >
                <h2 className="flex items-center gap-3 font-arabic text-2xl font-bold">
                  <span className="flex h-10 w-10 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
                    <Icon size={20} />
                  </span>
                  {title}
                </h2>
                <div className="mt-5 flex flex-col gap-3">
                  {body.map((p, i) => (
                    <p key={i} className="leading-relaxed text-brand-text/75">
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
