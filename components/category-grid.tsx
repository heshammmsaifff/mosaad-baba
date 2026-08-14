import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import { getHomeCategoriesCached, getCategoryProductCountsCached } from "@/lib/cached";
import { SectionHeading } from "@/components/section-heading";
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

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16">
      <div className="flex items-end justify-between gap-4">
        <SectionHeading title={title} sub={sub} />
        <Link
          href={`/${locale}/shop`}
          className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-brand-secondary transition-colors hover:text-brand-primary sm:inline-flex"
        >
          {viewAllLabel}
          <ArrowLeft size={15} className="ltr:rotate-180" />
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {categories.map((category) => {
          const name = locale === "ar" ? category.name_ar : category.name_en;
          const isEmpty = (counts.byCategory[category.id] ?? 0) === 0;

          if (isEmpty) {
            return (
              <div
                key={category.id}
                className="group relative aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15"
              >
                <SafeImage
                  src={category.image_url}
                  alt={name}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover grayscale transition-all duration-500"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-brand-text/80 to-brand-text/30" />
                <span className="absolute bottom-0 start-0 p-4 font-arabic text-lg font-bold text-brand-bg">
                  {name}
                </span>
                {/* Coming Soon badge */}
                <span className="absolute end-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-brand-primary/90 px-3 py-1 text-xs font-bold text-white shadow-lg">
                  <Clock size={12} />
                  {comingSoonText}
                </span>
              </div>
            );
          }

          return (
            <Link
              key={category.id}
              href={`/${locale}/shop?category=${category.slug}`}
              className="group relative aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15"
            >
              <SafeImage
                src={category.image_url}
                alt={name}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-brand-text/75 to-transparent" />
              <span className="absolute bottom-0 start-0 p-4 font-arabic text-lg font-bold text-brand-bg">
                {name}
              </span>
            </Link>
          );
        })}
      </div>

      <Link
        href={`/${locale}/shop`}
        className="mt-6 inline-flex w-full items-center justify-center gap-1.5 rounded-sharp border border-brand-secondary/30 py-3 text-sm font-medium text-brand-secondary transition-colors hover:border-brand-primary hover:text-brand-primary sm:hidden"
      >
        {viewAllLabel}
        <ArrowLeft size={15} className="ltr:rotate-180" />
      </Link>
    </section>
  );
}
