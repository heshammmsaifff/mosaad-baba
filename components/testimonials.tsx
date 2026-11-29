import Link from "@/components/market/market-link";
import { Quote } from "lucide-react";
import { getFeaturedReviewsCached } from "@/lib/cached";
import { StarRating } from "@/components/star-rating";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";

/** Social-proof band on the home page — staff-featured customer reviews. */
export async function Testimonials({
  locale,
  title,
  sub,
}: {
  locale: Locale;
  title: string;
  sub: string;
}) {
  const reviews = await getFeaturedReviewsCached(6);
  if (!reviews.length) return null;
  const isAr = locale === "ar";

  return (
    <section className="w-full border-y border-brand-secondary/15 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-16">
        <SectionHeading title={title} sub={sub} />
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => {
            const productName = isAr ? r.product_name_ar : r.product_name_en;
            return (
              <figure
                key={r.id}
                className="flex flex-col rounded-sharp border border-brand-secondary/15 bg-brand-bg p-6"
              >
                <Quote size={22} className="text-brand-primary/40 rtl:-scale-x-100" />
                {r.body && (
                  <blockquote className="mt-3 line-clamp-4 flex-1 text-sm leading-relaxed text-brand-text/80">
                    {r.body}
                  </blockquote>
                )}
                <figcaption className="mt-5 border-t border-brand-secondary/10 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{r.author_name}</span>
                    <StarRating value={r.rating} size={13} />
                  </div>
                  {productName && r.product_slug && (
                    <Link
                      href={`/${locale}/product/${r.product_slug}`}
                      className="mt-1 block truncate font-mono text-[11px] text-brand-secondary hover:text-brand-primary"
                    >
                      {productName}
                    </Link>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
