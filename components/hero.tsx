"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from "lucide-react";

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
  const [progressKey, setProgressKey] = useState(0);

  // Touch tracking for mobile swipe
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

  // Continuous auto-swipe timer (5 seconds) - not interrupted by hover
  useEffect(() => {
    const timer = setInterval(() => {
      goToNext();
    }, SLIDE_DURATION_MS);

    return () => clearInterval(timer);
  }, [goToNext, currentIndex]);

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
      className="group relative w-full overflow-hidden bg-neutral-900 select-none shadow-sm"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Slides Container - Aspect Ratio matching banner images */}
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
              {/* Background Image */}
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

              {/* Gradient Overlays */}
              <div
                className={`absolute inset-0 ${
                  isAr
                    ? "bg-gradient-to-l from-black/85 via-black/50 to-transparent"
                    : "bg-gradient-to-r from-black/85 via-black/50 to-transparent"
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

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
                  <h1 className="mt-1 sm:mt-2 md:mt-3 font-arabic text-sm sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold leading-tight text-white drop-shadow-md">
                    {slide.title}
                  </h1>

                  {/* Subtitle */}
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

      {/* Subtle Desktop-Only Navigation Arrows (Appears softly on hover) */}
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
    </section>
  );
}
