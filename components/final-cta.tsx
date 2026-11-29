import Link from "@/components/market/market-link";
import { ArrowLeft, PackageSearch } from "lucide-react";

export type FinalCtaDict = {
  kicker: string;
  title: string;
  body: string;
  button: string;
  secondary: string;
};

/**
 * Closing conversion band — the last thing before the footer, catching the
 * visitor who scrolled the whole page without clicking into the shop.
 */
export function FinalCta({
  locale,
  dict,
}: {
  locale: string;
  dict: FinalCtaDict;
}) {
  return (
    <section className="w-full bg-brand-bg px-5 py-16">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-sharp bg-brand-primary px-6 py-14 text-center text-brand-bg sm:px-12">
        {/* subtle geometric accents matching the brand */}
        <span
          aria-hidden
          className="pointer-events-none absolute -end-10 -top-10 h-40 w-40 rounded-full bg-brand-bg/10"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-12 -start-8 h-48 w-48 rounded-full bg-brand-secondary/20"
        />

        <div className="relative flex flex-col items-center">
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-brand-bg/70">
            {dict.kicker}
          </span>
          <h2 className="mt-4 max-w-2xl font-arabic text-3xl font-bold leading-tight sm:text-4xl">
            {dict.title}
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed text-brand-bg/85">
            {dict.body}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={`/${locale}/shop`}
              className="inline-flex items-center gap-2 rounded-sharp bg-brand-bg px-8 py-4 text-base font-semibold text-brand-primary shadow-sm transition-transform hover:scale-105"
            >
              {dict.button}
              <ArrowLeft size={18} className="ltr:rotate-180" />
            </Link>
            <Link
              href={`/${locale}/track`}
              className="inline-flex items-center gap-2 rounded-sharp border border-brand-bg/40 px-7 py-4 font-medium text-brand-bg transition-colors hover:bg-brand-bg/10"
            >
              <PackageSearch size={17} />
              {dict.secondary}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
