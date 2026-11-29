"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "@/components/market/market-link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import type { HeaderRow } from "@/lib/catalog";
import type { Locale } from "@/i18n/config";

const SLIDE_DURATION_MS = 5000;

export function PromoBannerCarousel({
  headers,
  locale,
  ctaLabel,
}: {
  headers: HeaderRow[];
  locale: Locale;
  ctaLabel: string;
}) {
  const isAr = locale === "ar";
  const total = headers.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Touch tracking for mobile swipe
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goToSlide = (idx: number) => {
    setCurrentIndex(idx);
  };

  // Auto-play timer (slides every 5s like hero, pauses on mouse hover)
  useEffect(() => {
    if (isPaused || total <= 1) return;

    const timer = setInterval(() => {
      goToNext();
    }, SLIDE_DURATION_MS);

    return () => clearInterval(timer);
  }, [goToNext, isPaused, total, currentIndex]);

  // Touch event handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null) {
      const minSwipeDistance = 45;
      if (Math.abs(touchDeltaX.current) > minSwipeDistance) {
        if (isAr) {
          if (touchDeltaX.current > 0) goToNext();
          else goToPrev();
        } else {
          if (touchDeltaX.current < 0) goToNext();
          else goToPrev();
        }
      }
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={isAr ? "بانر العروض" : "Promo Banners"}
      className="w-full px-5 pt-8 select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="group relative mx-auto max-w-6xl overflow-hidden rounded-sharp border border-brand-secondary/15 shadow-sm bg-neutral-900">
        <div className="relative aspect-[16/6] w-full sm:aspect-[16/5] overflow-hidden">
          {headers.map((header, idx) => {
            const isActive = idx === currentIndex;
            const title = isAr ? header.title_ar : header.title_en;
            const subtitle = isAr ? header.subtitle_ar : header.subtitle_en;
            const hasText = Boolean(title || subtitle);

            const content = (
              <div
                key={header.id}
                aria-hidden={!isActive}
                className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-in-out ${
                  isActive
                    ? "opacity-100 z-10 pointer-events-auto"
                    : "opacity-0 z-0 pointer-events-none"
                }`}
              >
                <SafeImage
              cldWidth={1400}
                  src={header.image_url}
                  alt={title ?? "Mosaad Baba Promo"}
                  fill
                  sizes="(max-width: 1152px) 100vw, 1152px"
                  className={`object-cover transition-transform duration-7000 ease-out ${
                    isActive ? "scale-105" : "scale-100"
                  }`}
                  priority={idx === 0}
                />

                {hasText && (
                  <>
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-t from-brand-text/75 via-brand-text/30 to-transparent ltr:bg-gradient-to-r rtl:bg-gradient-to-l"
                    />
                    <div
                      className={`absolute inset-0 flex flex-col justify-center gap-2 sm:gap-3 p-5 text-brand-bg sm:p-12 transition-all duration-700 delay-100 ${
                        isActive
                          ? "translate-y-0 opacity-100"
                          : "translate-y-3 opacity-0"
                      }`}
                    >
                      {title && (
                        <h2 className="max-w-lg font-arabic text-xl font-bold leading-tight drop-shadow sm:text-3xl md:text-4xl">
                          {title}
                        </h2>
                      )}
                      {subtitle && (
                        <p className="max-w-md text-xs text-brand-bg/90 drop-shadow line-clamp-2 sm:text-base sm:line-clamp-3">
                          {subtitle}
                        </p>
                      )}
                      {header.link && (
                        <span className="mt-1 sm:mt-2 inline-flex w-fit items-center gap-1.5 sm:gap-2 rounded-sharp bg-brand-primary px-4 py-2 sm:px-6 sm:py-3 text-xs sm:text-sm font-semibold text-brand-bg transition-colors hover:bg-brand-secondary">
                          {ctaLabel}
                          <ArrowLeft size={16} className="ltr:rotate-180" />
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            );

            if (header.link) {
              return (
                <Link
                  key={header.id}
                  href={resolveLink(header.link, locale)}
                  tabIndex={isActive ? 0 : -1}
                  className="block"
                >
                  {content}
                </Link>
              );
            }

            return content;
          })}
        </div>

        {/* Navigation Arrows (visible on hover on desktop) */}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                isAr ? goToNext() : goToPrev();
              }}
              aria-label={isAr ? "البانر التالي" : "Previous banner"}
              className="hidden sm:flex absolute start-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white border border-white/20 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-brand-primary hover:scale-105 active:scale-95"
            >
              {isAr ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                isAr ? goToPrev() : goToNext();
              }}
              aria-label={isAr ? "البانر السابق" : "Next banner"}
              className="hidden sm:flex absolute end-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white border border-white/20 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-brand-primary hover:scale-105 active:scale-95"
            >
              {isAr ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>

            {/* Indicator Dots */}
            <div className="absolute bottom-3 inset-x-0 z-20 flex items-center justify-center gap-1.5">
              {headers.map((h, i) => {
                const isActive = i === currentIndex;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => goToSlide(i)}
                    aria-label={`${isAr ? "بانر" : "Banner"} ${i + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isActive
                        ? "w-7 bg-brand-primary"
                        : "w-2 bg-white/40 hover:bg-white/70"
                    }`}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function resolveLink(link: string, locale: string): string {
  if (/^https?:\/\//i.test(link)) return link;
  const path = link.startsWith("/") ? link : `/${link}`;
  return path.startsWith(`/${locale}`) ? path : `/${locale}${path}`;
}
