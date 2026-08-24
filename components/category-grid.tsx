import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getHomeCategoriesCached, getCategoryProductCountsCached } from "@/lib/cached";
import { SectionHeading } from "@/components/section-heading";
import { CategoryScroller } from "@/components/category-scroller";
import type { Locale } from "@/i18n/config";

export async function CategoryGrid({
  locale,
  title,
  sub,
  viewAllLabel,
}: {
  locale: Locale;
  title: string;
  sub: string;
  viewAllLabel: string;
}) {
  const [categories, counts] = await Promise.all([
    getHomeCategoriesCached(),
    getCategoryProductCountsCached(),
  ]);
  if (!categories.length) return null;

  const comingSoonText = locale === "ar" ? "قريبًا" : "Coming Soon";
  const productCountSuffix = locale === "ar" ? "منتج" : "products";

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-12 md:py-16">
      {/* Heading only — without top right link */}
      <div>
        <SectionHeading title={title} sub={sub} />
      </div>

      {/* Horizontal Category Scroller */}
      <CategoryScroller
        locale={locale}
        categories={categories}
        counts={counts}
        comingSoonText={comingSoonText}
        productCountSuffix={productCountSuffix}
      />

      {/* View All Button below categories for ALL screens */}
      <div className="mt-8 flex justify-center w-full">
        <Link
          href={`/${locale}/shop`}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-sharp border border-brand-secondary/30 bg-white px-8 py-3 text-sm font-semibold text-brand-secondary shadow-sm transition-all hover:border-brand-primary hover:bg-brand-primary hover:text-brand-bg"
        >
          <span>{viewAllLabel}</span>
          <ArrowLeft size={16} className="ltr:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
