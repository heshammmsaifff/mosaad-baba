import { getAllReviews } from "@/lib/reviews";
import { ReviewsList } from "@/components/dashboard/reviews-list";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { requireAdminPage } from "@/lib/auth";
import { toMarket } from "@/lib/market";

export default async function ReviewsAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);
  const reviews = await getAllReviews();
  const pendingCount = reviews.filter((r) => !r.is_approved).length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageReviews}
        </h1>
        <div className="rounded-sharp bg-brand-secondary px-4 py-2 text-sm font-bold text-brand-bg">
          {pendingCount} {dict.dashboard.reviewsModeration.pending}
        </div>
      </div>

      {reviews.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.reviewsModeration.empty}</p>
      ) : (
        <ReviewsList locale={locale} reviews={reviews} dict={dict.dashboard} />
      )}
    </div>
  );
}
