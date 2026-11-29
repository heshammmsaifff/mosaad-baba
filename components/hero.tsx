"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { SafeImage } from "@/components/safe-image";
import Link from "@/components/market/market-link";
import {
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import type { HeroSlideRow, HeroTextSize } from "@/lib/catalog";

export type HeroDict = {
  kicker: string;
  brandLine1: string;
  brandLine2: string;
  tagline: string;
  shop: string;
  more: string;
};

export type HeroSlide = {
  id: string;
  imageUrl: string | null;
  kicker: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  badge?: string;
  titleColor: string | null;
  titleSize: HeroTextSize;
  subtitleColor: string | null;
  subtitleSize: HeroTextSize;
};

/**
 * Staff pick a size token per slide in the dashboard; each maps to a full
 * responsive chain so the hero keeps scaling properly on small screens.
 * These strings must stay literal for Tailwind to pick the classes up.
 */
const TITLE_SIZE_CLASS: Record<HeroTextSize, string> = {
  xs: "text-xs sm:text-lg md:text-xl lg:text-2xl xl:text-3xl",
  sm: "text-[13px] sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl",
  md: "text-sm sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl",
  lg: "text-base sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl",
  xl: "text-lg sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl",
};

const SUBTITLE_SIZE_CLASS: Record<HeroTextSize, string> = {
  xs: "text-[9px] sm:text-[10px] md:text-[11px] lg:text-xs",
  sm: "text-[9px] sm:text-[11px] md:text-xs lg:text-sm",
  md: "text-[10px] sm:text-xs md:text-sm lg:text-base",
  lg: "text-xs sm:text-sm md:text-base lg:text-lg",
  xl: "text-sm sm:text-base md:text-lg lg:text-xl",
};

function toTextSize(value: string | null | undefined): HeroTextSize {
  return value === "xs" || value === "sm" || value === "lg" || value === "xl"
    ? value
    : "md";
}

const SLIDE_DURATION_MS = 5000; // 5 seconds auto-swipe

function resolveHeroLink(link: string | null | undefined, locale: string): string {
  if (!link) return `/${locale}/shop`;
  if (/^https?:\/\//i.test(link)) return link;
  const path = link.startsWith("/") ? link : `/${link}`;
  return path.startsWith(`/${locale}`) ? path : `/${locale}${path}`;
}

function getFallbackSlide(dict: HeroDict, locale: string): HeroSlide {
  const isAr = locale === "ar";
  return {
    id: "default-slide",
    imageUrl: null,
    badge: undefined,
    kicker: dict.kicker || (isAr ? "متجرك الإلكتروني الشامل" : "Your all-in-one online store"),
    title: `${dict.brandLine1 || (isAr ? "مسعد" : "Mosaad")} ${dict.brandLine2 || (isAr ? "بابا" : "Baba")} — ${isAr ? "لكل ركن في بيتك" : "For Every Home"}`,
    subtitle:
      dict.tagline ||
      (isAr
        ? "تشكيلة متنوعة مختارة بعناية من إلكترونيات وأزياء ومستلزمات منزلية بأسعار تنافسية."
        : "A diverse selection of hand-picked electronics, fashion & home essentials at competitive prices."),
    ctaText: dict.shop || (isAr ? "تسوّق الآن" : "Shop Now"),
    ctaLink: `/${locale}/shop`,
    titleColor: null,
    titleSize: "md",
    subtitleColor: null,
    subtitleSize: "md",
  };
}

export function Hero({
  dict,
  locale,
  initialSlides,
}: {
  dict: HeroDict;
  locale: string;
  initialSlides?: HeroSlideRow[];
}) {
  const isAr = locale === "ar";

  const rawSlides: HeroSlide[] =
    initialSlides && initialSlides.length > 0
      ? initialSlides.map((s) => {
          const title =
            (isAr ? s.title_ar : s.title_en) ||
            `${dict.brandLine1 || (isAr ? "مسعد" : "Mosaad")} ${dict.brandLine2 || (isAr ? "بابا" : "Baba")}`;
          const subtitle = (isAr ? s.subtitle_ar : s.subtitle_en) || dict.tagline || "";
          const kicker = (isAr ? s.kicker_ar : s.kicker_en) || dict.kicker || "";
          const badge = (isAr ? s.badge_ar : s.badge_en) || undefined;
          const ctaText =
            (isAr ? s.cta_text_ar : s.cta_text_en) ||
            dict.shop ||
            (isAr ? "تسوّق الآن" : "Shop Now");
          const ctaLink = resolveHeroLink(s.cta_link, locale);
          const validImageUrl =
            s.image_url && !s.image_url.startsWith("/hero") && s.image_url.trim() !== ""
              ? s.image_url
              : null;

          return {
            id: s.id,
            imageUrl: validImageUrl,
            badge: badge || undefined,
            kicker,
            title,
            subtitle,
            ctaText,
            ctaLink,
            titleColor: s.title_color || null,
            titleSize: toTextSize(s.title_size),
            subtitleColor: s.subtitle_color || null,
            subtitleSize: toTextSize(s.subtitle_size),
          };
        })
      : [];

  const slides: HeroSlide[] =
    rawSlides.length > 0 ? rawSlides : [getFallbackSlide(dict, locale)];

  const totalSlides = slides.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [progressKey, setProgressKey] = useState(0);

  // Touch tracking for mobile swipe
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);

  const goToNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
    setProgressKey((k) => k + 1);
  }, [totalSlides]);

  const goToPrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
    setProgressKey((k) => k + 1);
  }, [totalSlides]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setProgressKey((k) => k + 1);
  };

  // Continuous auto-swipe timer (5 seconds) - not interrupted by hover
  useEffect(() => {
    if (totalSlides <= 1) return;
    const timer = setInterval(() => {
      goToNext();
    }, SLIDE_DURATION_MS);

    return () => clearInterval(timer);
  }, [goToNext, currentIndex, totalSlides]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        if (isAr) goToNext();
        else goToPrev();
      } else if (e.key === "ArrowRight") {
        if (isAr) goToPrev();
        else goToNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAr, goToNext, goToPrev]);

  // Touch event handlers for mobile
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
      aria-label={isAr ? "عروض المتجر الرئيسية" : "Main store promotions"}
      className="group relative w-full overflow-hidden bg-neutral-950 select-none shadow-sm"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Slides Container - Aspect Ratio matching banner images */}
      <div className="relative w-full aspect-[1600/892] min-h-[300px] sm:min-h-[380px] md:min-h-0 overflow-hidden bg-neutral-950">
        {slides.map((slide, index) => {
          const isActive = index === currentIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-in-out ${
                isActive
                  ? "opacity-100 z-10 pointer-events-auto"
                  : "opacity-0 z-0 pointer-events-none"
              }`}
            >
              {/* Background: Image or Pure Black Background */}
              {slide.imageUrl ? (
                <>
                  {/* SafeImage serves Cloudinary URLs straight from the CDN
                      instead of re-optimising the full-bleed hero on Vercel. */}
                  <SafeImage
              cldWidth={1600}
                    src={slide.imageUrl}
                    alt={slide.title}
                    fill
                    priority={index === 0}
                    sizes="100vw"
                    className={`object-cover object-center transition-transform duration-7000 ease-out ${
                      isActive ? "scale-105" : "scale-100"
                    }`}
                  />

                  {/* Gradient Overlays */}
                  <div
                    className={`absolute inset-0 ${
                      isAr
                        ? "bg-gradient-to-l from-black/85 via-black/50 to-transparent"
                        : "bg-gradient-to-r from-black/85 via-black/50 to-transparent"
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                </>
              ) : (
                /* Elegant, pure black background with subtle luxury gradient accents */
                <div className="absolute inset-0 bg-black">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(197,143,62,0.12),transparent_50%),radial-gradient(circle_at_80%_70%,rgba(255,255,255,0.03),transparent_60%)]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/90 to-neutral-950" />
                  <div className="absolute -top-24 -start-24 h-80 w-80 rounded-full bg-brand-primary/10 blur-3xl pointer-events-none" />
                  <div className="absolute -bottom-24 -end-24 h-80 w-80 rounded-full bg-brand-secondary/15 blur-3xl pointer-events-none" />
                </div>
              )}

              {/* Slide Content */}
              <div className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 sm:px-8 md:px-12 lg:px-16">
                <div
                  className={`max-w-[70%] sm:max-w-xl md:max-w-2xl flex flex-col items-start transition-all duration-700 delay-100 ${
                    isActive
                      ? "translate-y-0 opacity-100"
                      : "translate-y-4 opacity-0"
                  }`}
                >
                  {/* Badge & Kicker */}
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                    {slide.badge && (
                      <span className="inline-flex items-center gap-1 rounded-sharp bg-brand-primary px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 md:px-3 md:py-1 text-[9px] sm:text-xs font-semibold text-white shadow-sm">
                        <Sparkles size={10} className="shrink-0 text-brand-alert sm:size-3" />
                        {slide.badge}
                      </span>
                    )}
                    <span className="font-mono text-[9px] sm:text-xs font-medium uppercase tracking-wider text-brand-alert drop-shadow">
                      {slide.kicker}
                    </span>
                  </div>

                  {/* Title */}
                  <h1
                    style={slide.titleColor ? { color: slide.titleColor } : undefined}
                    className={`mt-1 sm:mt-2 md:mt-3 font-arabic ${TITLE_SIZE_CLASS[slide.titleSize]} font-bold leading-tight drop-shadow-md ${
                      slide.titleColor ? "" : "text-white"
                    }`}
                  >
                    {slide.title}
                  </h1>

                  {/* Subtitle */}
                  <p
                    style={slide.subtitleColor ? { color: slide.subtitleColor } : undefined}
                    className={`mt-1 sm:mt-2 md:mt-3 line-clamp-1 sm:line-clamp-2 max-w-lg ${SUBTITLE_SIZE_CLASS[slide.subtitleSize]} font-medium drop-shadow ${
                      slide.subtitleColor ? "" : "text-white/85"
                    }`}
                  >
                    {slide.subtitle}
                  </p>

                  {/* CTA Button */}
                  <div className="mt-2 sm:mt-4 md:mt-5 flex items-center gap-2 sm:gap-3">
                    <Link
                      href={slide.ctaLink}
                      className="group/btn inline-flex items-center gap-1.5 sm:gap-2 rounded-sharp bg-brand-primary px-3 py-1 sm:px-5 sm:py-2 md:px-6 md:py-2.5 text-[10px] sm:text-xs md:text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:bg-brand-primary/90 hover:shadow-xl active:scale-95"
                    >
                      <span>{slide.ctaText}</span>
                      {isAr ? (
                        <ArrowLeft
                          size={14}
                          className="transition-transform duration-200 group-hover/btn:-translate-x-1 sm:size-4"
                        />
                      ) : (
                        <ArrowRight
                          size={14}
                          className="transition-transform duration-200 group-hover/btn:translate-x-1 sm:size-4"
                        />
                      )}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle Desktop-Only Navigation Arrows (Appears softly on hover when > 1 slide) */}
      {totalSlides > 1 && (
        <>
          <button
            type="button"
            onClick={isAr ? goToNext : goToPrev}
            aria-label={isAr ? "الشريحة التالية" : "Previous slide"}
            className="hidden sm:flex absolute start-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/30 backdrop-blur-md text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-brand-primary hover:border-brand-primary hover:scale-110 active:scale-95"
          >
            {isAr ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>

          <button
            type="button"
            onClick={isAr ? goToPrev : goToNext}
            aria-label={isAr ? "الشريحة السابقة" : "Next slide"}
            className="hidden sm:flex absolute end-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/30 backdrop-blur-md text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-brand-primary hover:border-brand-primary hover:scale-110 active:scale-95"
          >
            {isAr ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
          </button>

          {/* Clean Minimalist Progress Indicators (Centered at bottom) */}
          <div className="absolute bottom-2.5 sm:bottom-4 md:bottom-5 inset-x-0 z-20 flex items-center justify-center gap-2">
            {slides.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`${isAr ? "شريحة" : "Slide"} ${idx + 1}`}
                  className={`group/dot relative h-1 sm:h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                    isActive
                      ? "w-8 sm:w-14 bg-white/30"
                      : "w-2 sm:w-3 bg-white/40 hover:bg-white/70"
                  }`}
                >
                  {isActive && (
                    <span
                      key={progressKey}
                      style={{
                        animationDuration: `${SLIDE_DURATION_MS}ms`,
                      }}
                      className="absolute inset-0 bg-brand-primary rounded-full origin-left animate-hero-progress"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
