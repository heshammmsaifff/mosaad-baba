import Image from "next/image";
import Link from "next/link";
import { getHomeCategories } from "@/lib/catalog";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";

export async function CategoryGrid({
  locale,
  title,
  sub,
}: {
  locale: Locale;
  title: string;
  sub: string;
}) {
  const categories = await getHomeCategories();
  if (!categories.length) return null;

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16">
      <SectionHeading title={title} sub={sub} />
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {categories.map((category) => {
          const name = locale === "ar" ? category.name_ar : category.name_en;
          return (
            <Link
              key={category.id}
              href={`/${locale}/shop?category=${category.slug}`}
              className="group relative aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15"
            >
              {category.image_url && (
                <Image
                  src={category.image_url}
                  alt={name}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-brand-text/75 to-transparent" />
              <span className="absolute bottom-0 start-0 p-4 font-arabic text-lg font-bold text-brand-bg">
                {name}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
