import Link from "@/components/market/market-link";
import { HeartHandshake, ArrowLeft } from "lucide-react";

export type DonateBandDict = {
  kicker: string;
  title: string;
  body: string;
  button: string;
};

/** Simple homepage donation call-out (placed low on the page). */
export function DonateBand({
  locale,
  dict,
}: {
  locale: string;
  dict: DonateBandDict;
}) {
  return (
    <section className="w-full bg-brand-bg px-5 py-16">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 rounded-sharp border border-brand-primary/25 bg-brand-primary/5 px-6 py-10 text-center sm:flex-row sm:justify-between sm:text-start">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sharp bg-brand-primary/15 text-brand-primary">
            <HeartHandshake size={26} />
          </span>
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand-primary">
              {dict.kicker}
            </span>
            <h2 className="mt-1 font-arabic text-2xl font-bold text-brand-text">
              {dict.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-brand-text/70">
              {dict.body}
            </p>
          </div>
        </div>
        <Link
          href={`/${locale}/donate`}
          className="inline-flex shrink-0 items-center gap-2 rounded-sharp bg-brand-primary px-7 py-3.5 font-semibold text-brand-bg transition-colors hover:bg-brand-secondary"
        >
          {dict.button}
          <ArrowLeft size={16} className="ltr:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
