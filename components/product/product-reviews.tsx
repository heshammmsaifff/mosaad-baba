import { getApprovedReviews, getProductRatings, hasUserReviewed } from "@/lib/reviews";
import { getSessionUser } from "@/lib/auth";
import { StarRating } from "@/components/star-rating";
import { SectionHeading } from "@/components/section-heading";
import { ReviewForm, type ReviewFormDict } from "@/components/product/review-form";
import type { Locale } from "@/i18n/config";

export type ProductReviewsDict = ReviewFormDict & {
  title: string;
  empty: string;
  outOf: string;
};

/** Reviews section on the product page: summary, list, and submit form. */
export async function ProductReviews({
  productId,
  locale,
  dict,
}: {
  productId: string;
  locale: Locale;
  dict: ProductReviewsDict;
}) {
  const [reviews, ratings, user] = await Promise.all([
    getApprovedReviews(productId),
    getProductRatings([productId]),
    getSessionUser(),
  ]);
  const summary = ratings[productId];
  const alreadyReviewed = user ? await hasUserReviewed(productId) : false;

  const dateFmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <section id="reviews" className="mt-16 scroll-mt-24">
      <SectionHeading title={dict.title} />

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        {/* Summary + form */}
        <div className="flex flex-col gap-5">
          {summary && (
            <div className="rounded-sharp border border-brand-secondary/15 bg-white p-6 text-center">
              <span className="font-mono text-5xl font-bold text-brand-text">
                {summary.avg.toFixed(1)}
              </span>
              <span className="ms-1 text-sm text-brand-text/50">{dict.outOf}</span>
              <div className="mt-3 flex justify-center">
                <StarRating value={summary.avg} count={summary.count} size={18} />
              </div>
            </div>
          )}
          <ReviewForm
            productId={productId}
            locale={locale}
            isLoggedIn={!!user}
            alreadyReviewed={alreadyReviewed}
            defaultName={user?.fullName ?? ""}
            dict={dict}
          />
        </div>

        {/* Review list */}
        <div className="lg:col-span-2">
          {reviews.length === 0 ? (
            <p className="rounded-sharp border border-dashed border-brand-secondary/25 p-10 text-center text-sm text-brand-text/50">
              {dict.empty}
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {reviews.map((r) => (
                <li
                  key={r.id}
                  className="rounded-sharp border border-brand-secondary/15 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{r.author_name}</span>
                    <StarRating value={r.rating} size={14} />
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-brand-text/40">
                    {dateFmt.format(new Date(r.created_at))}
                  </p>
                  {r.body && (
                    <p className="mt-3 text-sm leading-relaxed text-brand-text/75">
                      {r.body}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
