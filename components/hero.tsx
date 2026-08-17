"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowLeft, ArrowRight, Sparkles } from "lucide-react";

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
  imageUrl: string;
  kicker: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  badge?: string;
};

const SLIDE_DURATION_MS = 5000; // 5 seconds auto-swipe

/** Localized hero slides with rich e-commerce content */
function getSlides(dict: HeroDict, locale: string): HeroSlide[] {
  const isAr = locale === "ar";
  const shopLink = `/${locale}/shop`;

  if (isAr) {
    return [
      {
        id: "slide-1",
        imageUrl: "/hero11.jpeg",
        badge: "الأكثر طلباً",
        kicker: dict.kicker || "أدوات وأجهزة منزلية",
        title: `${dict.brandLine1 || "مسعد"} ${dict.brandLine2 || "بابا"} — لكل ركن في بيتك`,
        subtitle:
          dict.tagline ||
          "تشكيلة مختارة بعناية من أفضل الأجهزة والأدوات المنزلية بجودة استثنائية وأسعار تنافسية.",
        ctaText: dict.shop || "تسوّق الآن",
        ctaLink: shopLink,
      },
      {
        id: "slide-2",
        imageUrl: "/hero12.jpeg",
        badge: "عروض حصرية",
        kicker: "أجهزة المطبخ الذكية",
        title: "ارتقِ بتجربة الطهي مع أحدث الأجهزة العصرية",
        subtitle:
          "قلايات هوائية، خلاطات قوية، وعجانات متطورة تجعل تحضير كل وجبة أسهل وأسرع.",
        ctaText: "تسوّق الآن",
        ctaLink: shopLink,
      },
      {
        id: "slide-3",
        imageUrl: "/hero13.jpeg",
        badge: "جودة وضمان",
        kicker: "أطقم الطهي الفاخرة",
        title: "أواني طهي تدوم لسنوات بأداء فائق وتوزيع حراري مثالي",
        subtitle:
          "مجموعات جرانيت وسيراميك وستانلس ستيل خالية من المواد الضارة لطهي صحي وممتع.",
        ctaText: "تسوّق الآن",
        ctaLink: shopLink,
      },
    ];
  }

  return [
    {
      id: "slide-1",
      imageUrl: "/hero11.jpeg",
      badge: "Best Seller",
      kicker: dict.kicker || "Home appliances & kitchenware",
      title: `${dict.brandLine1 || "Mosaad"} ${dict.brandLine2 || "Baba"} — For Every Home`,
      subtitle:
        dict.tagline ||
        "A curated selection of premium kitchenware and home appliances at competitive prices.",
      ctaText: dict.shop || "Shop Now",
      ctaLink: shopLink,
    },
    {
      id: "slide-2",
      imageUrl: "/hero12.jpeg",
      badge: "Exclusive Deals",
      kicker: "Smart Kitchen Appliances",
      title: "Elevate Your Cooking with Modern Appliances",
      subtitle:
        "High-performance air fryers, blenders, and food processors for effortless meals.",
      ctaText: "Shop Now",
      ctaLink: shopLink,
    },
    {
      id: "slide-3",
      imageUrl: "/hero13.jpeg",
      badge: "Guaranteed Quality",
      kicker: "Premium Cookware",
      title: "Durable Cookware Built for Exceptional Performance",
      subtitle:
        "Non-stick granite, ceramic, and stainless steel cookware sets for healthy cooking.",
      ctaText: "Shop Now",
      ctaLink: shopLink,
    },
  ];
}

export function Hero({ dict, locale }: { dict: HeroDict; locale: string }) {
  const isAr = locale === "ar";
  const slides = getSlides(dict, locale);
  const totalSlides = slides.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progressKey, setProgressKey] = useState(0);

  // Touch and drag tracking
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef<number>(0);

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
    setProgressKey((k) => k + 1);
  }, [totalSlides]);

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
    setProgressKey((k) => k + 1);
  }, [totalSlides]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
    setProgressKey((k) => k + 1);
  };

  // Auto-swipe timer (every 5 seconds)
  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      goToNext();
    }, SLIDE_DURATION_MS);

    return () => clearInterval(timer);
  }, [isPaused, goToNext, currentIndex]);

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

  // Touch event handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
    setIsPaused(true);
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
          // In RTL: swipe left (negative delta) means previous, swipe right (positive) means next
          if (touchDeltaX.current > 0) goToNext();
          else goToPrev();
        } else {
          // In LTR: swipe left (negative delta) means next, swipe right (positive) means previous
          if (touchDeltaX.current < 0) goToNext();
          else goToPrev();
        }
      }
    }
    touchStartX.current = null;
    touchDeltaX.current = 0;
    setIsPaused(false);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={isAr ? "عروض المتجر الرئيسية" : "Main store promotions"}
      className="group relative w-full overflow-hidden bg-neutral-900 select-none shadow-sm"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Slides Container - Aspect Ratio exactly matching banner images (1600x892 / ~16:9) */}
      <div className="relative w-full aspect-[1600/892] overflow-hidden">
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
              {/* Background Image - Matches container aspect ratio exactly */}
              <Image
                src={slide.imageUrl}
                alt={slide.title}
                fill
                priority={index === 0}
                sizes="100vw"
                className={`object-cover object-center transition-transform duration-7000 ease-out ${
                  isActive ? "scale-105" : "scale-100"
                }`}
              />

              {/* Gradient Overlays for optimal readability and rich contrast */}
              {/* Directional gradient */}
              <div
                className={`absolute inset-0 ${
                  isAr
                    ? "bg-gradient-to-l from-black/85 via-black/50 to-transparent"
                    : "bg-gradient-to-r from-black/85 via-black/50 to-transparent"
                }`}
              />
              {/* Subtle top/bottom vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

              {/* Slide Content Overlay */}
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
                  <h1 className="mt-1 sm:mt-2 md:mt-3 font-arabic text-sm sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold leading-tight text-white drop-shadow-md">
                    {slide.title}
                  </h1>

                  {/* Subtitle - responsive line clamp */}
                  <p className="mt-1 sm:mt-2 md:mt-3 line-clamp-1 sm:line-clamp-2 max-w-lg text-[10px] sm:text-xs md:text-sm lg:text-base font-medium text-white/85 drop-shadow">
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

      {/* Navigation Arrows (Prev / Next) */}
      <button
        type="button"
        onClick={isAr ? goToNext : goToPrev}
        aria-label={isAr ? "الشريحة التالية" : "Previous slide"}
        className="absolute start-1.5 sm:start-3 md:start-4 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 sm:h-9 sm:w-9 md:h-11 md:w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md border border-white/15 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-black/80 hover:scale-105 active:scale-90"
      >
        {isAr ? (
          <ChevronRight size={16} className="shrink-0 sm:size-5 md:size-6" />
        ) : (
          <ChevronLeft size={16} className="shrink-0 sm:size-5 md:size-6" />
        )}
      </button>

      <button
        type="button"
        onClick={isAr ? goToPrev : goToNext}
        aria-label={isAr ? "الشريحة السابقة" : "Next slide"}
        className="absolute end-1.5 sm:end-3 md:end-4 top-1/2 -translate-y-1/2 z-20 flex h-7 w-7 sm:h-9 sm:w-9 md:h-11 md:w-11 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md border border-white/15 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-black/80 hover:scale-105 active:scale-90"
      >
        {isAr ? (
          <ChevronLeft size={16} className="shrink-0 sm:size-5 md:size-6" />
        ) : (
          <ChevronRight size={16} className="shrink-0 sm:size-5 md:size-6" />
        )}
      </button>

      {/* Bottom Indicators with 5-Second Progress Animation */}
      <div className="absolute bottom-2 sm:bottom-3 md:bottom-4 inset-x-0 z-20 flex items-center justify-center gap-1 sm:gap-2">
        {slides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToSlide(idx)}
              aria-label={`${isAr ? "انتقل إلى الشريحة" : "Go to slide"} ${idx + 1}`}
              aria-current={isActive ? "true" : "false"}
              className={`group/dot relative h-1 sm:h-1.5 md:h-2 rounded-full overflow-hidden transition-all duration-300 ${
                isActive
                  ? "w-6 sm:w-10 md:w-12 bg-white/30"
                  : "w-1.5 sm:w-2 md:w-2.5 bg-white/40 hover:bg-white/70"
              }`}
            >
              {isActive && (
                <span
                  key={progressKey}
                  style={{
                    animationDuration: `${SLIDE_DURATION_MS}ms`,
                    animationPlayState: isPaused ? "paused" : "running",
                  }}
                  className="absolute inset-0 bg-brand-primary rounded-full origin-left animate-hero-progress"
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
