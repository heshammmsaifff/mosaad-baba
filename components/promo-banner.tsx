import Link from "@/components/market/market-link";
import { ArrowLeft } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import { getActiveHeadersCached } from "@/lib/cached";
import { PromoBannerCarousel } from "@/components/promo-banner-carousel";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

/**
 * Admin-managed promo banner (mb_headers) at the top of the homepage.
 * Renders nothing when there's no active banner.
 * Auto-slides seamlessly like the Hero when multiple banners are active.
 */
export async function PromoBanner({
  locale,
  market,
  ctaLabel,
}: {
  locale: Locale;
  market: Market;
  ctaLabel: string;
}) {
  const headers = await getActiveHeadersCached(market);
  if (!headers || headers.length === 0) return null;

  if (headers.length > 1) {
    return (
      <PromoBannerCarousel
        headers={headers}
        locale={locale}
        ctaLabel={ctaLabel}
      />
    );
  }

  const header = headers[0];
  const isAr = locale === "ar";
  const title = isAr ? header.title_ar : header.title_en;
  const subtitle = isAr ? header.subtitle_ar : header.subtitle_en;
  const hasText = Boolean(title || subtitle);

  const inner = (
    <div className="relative mx-auto max-w-6xl overflow-hidden rounded-sharp border border-brand-secondary/15">
      <div className="relative aspect-[16/6] w-full sm:aspect-[16/5]">
        <SafeImage
              cldWidth={1400}
          src={header.image_url}
          alt={title ?? "Mosaad Baba"}
          fill
          sizes="(max-width: 1152px) 100vw, 1152px"
          className="object-cover"
          priority
        />
        {hasText && (
          <>
            <span
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-brand-text/70 via-brand-text/25 to-transparent ltr:bg-gradient-to-r rtl:bg-gradient-to-l"
            />
            <div className="absolute inset-0 flex flex-col justify-center gap-3 p-6 text-brand-bg sm:p-12">
              {title && (
                <h2 className="max-w-lg font-arabic text-2xl font-bold leading-tight drop-shadow sm:text-4xl">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="max-w-md text-sm text-brand-bg/90 drop-shadow sm:text-lg">
                  {subtitle}
                </p>
              )}
              {header.link && (
                <span className="mt-2 inline-flex w-fit items-center gap-2 rounded-sharp bg-brand-primary px-6 py-3 text-sm font-semibold text-brand-bg transition-colors group-hover:bg-brand-secondary">
                  {ctaLabel}
                  <ArrowLeft size={16} className="ltr:rotate-180" />
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <section className="w-full px-5 pt-8">
      {header.link ? (
        <Link href={resolveLink(header.link, locale)} className="group block">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </section>
  );
}

/** Internal store paths get the locale prefix; external URLs pass through. */
function resolveLink(link: string, locale: string): string {
  if (/^https?:\/\//i.test(link)) return link;
  const path = link.startsWith("/") ? link : `/${link}`;
  return path.startsWith(`/${locale}`) ? path : `/${locale}${path}`;
}
