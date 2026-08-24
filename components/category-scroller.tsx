"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock, MoveHorizontal } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import type { Locale } from "@/i18n/config";
import type { Category } from "@/lib/catalog";
import type { CategoryProductCounts } from "@/lib/cached";

export function CategoryScroller({
  locale,
  categories,
  counts,
  comingSoonText,
  productCountSuffix,
}: {
  locale: Locale;
  categories: Category[];
  counts: CategoryProductCounts;
  comingSoonText: string;
  productCountSuffix?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollStart, setCanScrollStart] = useState(false);
  const [canScrollEnd, setCanScrollEnd] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  // Mouse Drag state
  const isDragging = useRef(false);
  const startX = useRef(0);
  const startScrollLeft = useRef(0);
  const hasMoved = useRef(false);

  const isAr = locale === "ar";

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    const maxScroll = scrollWidth - clientWidth;
    if (maxScroll <= 0) {
      setCanScrollStart(false);
      setCanScrollEnd(false);
      setScrollProgress(100);
      return;
    }

    const absScroll = Math.abs(scrollLeft);
    setCanScrollStart(absScroll > 15);
    setCanScrollEnd(absScroll < maxScroll - 15);

    const progress = Math.min(100, Math.max(0, (absScroll / maxScroll) * 100));
    setScrollProgress(progress);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (el) {
      el.addEventListener("scroll", checkScroll, { passive: true });
      window.addEventListener("resize", checkScroll);
      return () => {
        el.removeEventListener("scroll", checkScroll);
        window.removeEventListener("resize", checkScroll);
      };
    }
  }, [categories]);

  const handleScroll = (direction: "prev" | "next") => {
    if (!scrollRef.current) return;
    const container = scrollRef.current;
    const firstItem = container.querySelector("div, a") as HTMLElement | null;
    const cardWidth = firstItem ? firstItem.offsetWidth : 240;
    const scrollAmount = cardWidth * 1.6;

    const delta = isAr
      ? direction === "next" ? -scrollAmount : scrollAmount
      : direction === "next" ? scrollAmount : -scrollAmount;

    container.scrollBy({ left: delta, behavior: "smooth" });
  };

  // Mouse drag handlers for desktop
  const onMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    isDragging.current = true;
    hasMoved.current = false;
    startX.current = e.pageX - scrollRef.current.offsetLeft;
    startScrollLeft.current = scrollRef.current.scrollLeft;
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !scrollRef.current) return;
    e.preventDefault();
    hasMoved.current = true;
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX.current) * 1.5;
    scrollRef.current.scrollLeft = startScrollLeft.current - walk;
  };

  const onMouseUp = () => {
    isDragging.current = false;
  };

  return (
    <div className="group/scroller relative mt-6 w-full">
      {/* Floating Glassmorphism Side Paddle Navigation (Desktop) */}
      <button
        type="button"
        onClick={() => handleScroll("prev")}
        disabled={!canScrollStart}
        aria-label={isAr ? "السابق" : "Previous"}
        className={`hidden sm:flex absolute -start-4 top-1/2 -translate-y-1/2 z-20 h-12 w-12 items-center justify-center rounded-full border border-brand-secondary/20 bg-white/90 backdrop-blur-md text-brand-text shadow-xl transition-all duration-300 hover:bg-brand-primary hover:text-white hover:border-brand-primary hover:scale-110 active:scale-95 disabled:opacity-0 disabled:pointer-events-none ${
          canScrollStart ? "opacity-90 group-hover/scroller:opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {isAr ? <ChevronRight size={22} /> : <ChevronLeft size={22} />}
      </button>

      <button
        type="button"
        onClick={() => handleScroll("next")}
        disabled={!canScrollEnd}
        aria-label={isAr ? "التالي" : "Next"}
        className={`hidden sm:flex absolute -end-4 top-1/2 -translate-y-1/2 z-20 h-12 w-12 items-center justify-center rounded-full border border-brand-secondary/20 bg-white/90 backdrop-blur-md text-brand-text shadow-xl transition-all duration-300 hover:bg-brand-primary hover:text-white hover:border-brand-primary hover:scale-110 active:scale-95 disabled:opacity-0 disabled:pointer-events-none ${
          canScrollEnd ? "opacity-90 group-hover/scroller:opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {isAr ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
      </button>

      {/* Horizontal Scroll Track with Drag-to-Scroll */}
      <div
        ref={scrollRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        className="flex gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-3 pt-1 -mx-5 px-5 sm:mx-0 sm:px-0 scroll-smooth cursor-grab active:cursor-grabbing select-none"
      >
        {categories.map((category) => {
          const name = isAr ? category.name_ar : category.name_en;
          const productCount = counts.byCategory[category.id] ?? 0;
          const isEmpty = productCount === 0;

          if (isEmpty) {
            return (
              <div
                key={category.id}
                className="group relative w-[68vw] max-w-[280px] sm:w-[220px] md:w-[240px] lg:w-[260px] shrink-0 snap-start aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white shadow-sm"
              >
                <SafeImage
                  src={category.image_url}
                  alt={name}
                  fill
                  sizes="(max-width: 640px) 68vw, (max-width: 1024px) 240px, 260px"
                  className="object-cover grayscale transition-all duration-500 pointer-events-none"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-brand-text/90 via-brand-text/40 to-transparent" />
                <div className="absolute bottom-0 start-0 p-4 w-full">
                  <h3 className="font-arabic text-base sm:text-lg font-bold text-white leading-snug">
                    {name}
                  </h3>
                </div>
                {/* Coming Soon badge */}
                <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand-primary/90 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  <Clock size={11} />
                  {comingSoonText}
                </span>
              </div>
            );
          }

          return (
            <Link
              key={category.id}
              href={`/${locale}/shop?category=${category.slug}`}
              onClick={(e) => {
                // Prevent click navigation if user was dragging
                if (hasMoved.current) e.preventDefault();
              }}
              className="group relative w-[68vw] max-w-[280px] sm:w-[220px] md:w-[240px] lg:w-[260px] shrink-0 snap-start aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white shadow-sm transition-all hover:border-brand-primary hover:shadow-md"
            >
              <SafeImage
                src={category.image_url}
                alt={name}
                fill
                sizes="(max-width: 640px) 68vw, (max-width: 1024px) 240px, 260px"
                className="object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-brand-text/90 via-brand-text/30 to-transparent" />
              <div className="absolute bottom-0 start-0 p-4 w-full">
                <h3 className="font-arabic text-base sm:text-lg font-bold text-white leading-snug group-hover:text-brand-primary transition-colors">
                  {name}
                </h3>
                <span className="text-[11px] text-white/80 font-medium block mt-0.5">
                  {productCount} {productCountSuffix ?? (isAr ? "منتج" : "products")}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Dynamic Scroll Progress Indicator Capsule */}
      <div className="mt-4 flex items-center justify-center gap-2">
        <div className="relative h-1.5 w-28 sm:w-36 rounded-full bg-brand-secondary/15 overflow-hidden">
          <div
            className="absolute top-0 bottom-0 rounded-full bg-brand-primary transition-all duration-150"
            style={{
              width: "35%",
              [isAr ? "right" : "left"]: `${(scrollProgress * 0.65)}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
