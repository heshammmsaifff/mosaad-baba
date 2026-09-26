"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, X, Loader2 } from "lucide-react";

/**
 * Debounced product search. Writes the term into the URL (`?q=`) so the server
 * component re-queries; `useTransition` keeps the current list on screen and
 * shows a spinner instead of blanking the page while the new page streams in.
 */
export function ProductSearchBar({
  locale,
  initialQuery,
  resultCount,
}: {
  locale: string;
  initialQuery: string;
  resultCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const isAr = locale === "ar";
  // Skip the debounce on first render so landing on ?q=… doesn't re-navigate.
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const id = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const term = value.trim();
      if (term) params.set("q", term);
      else params.delete("q");
      // Any new search starts from the first page.
      params.delete("page");
      const qs = params.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname));
    }, 350);
    return () => clearTimeout(id);
    // searchParams/pathname are read fresh inside the timeout on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const clear = () => setValue("");

  return (
    <div className="mb-4 flex flex-col gap-1.5">
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-brand-text/40 start-3"
        />
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={
            isAr
              ? "ابحث بالاسم أو الرابط أو كود المنتج (SKU)…"
              : "Search by name, slug or SKU…"
          }
          aria-label={isAr ? "بحث عن منتج" : "Search products"}
          className="w-full rounded-sharp border border-brand-secondary/25 bg-white py-2.5 text-sm text-brand-text outline-none transition-colors focus:border-brand-primary ps-9 pe-20"
        />
        <div className="absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5 end-3">
          {isPending && (
            <Loader2 size={15} className="animate-spin text-brand-primary" />
          )}
          {value && !isPending && (
            <button
              type="button"
              onClick={clear}
              aria-label={isAr ? "مسح البحث" : "Clear search"}
              className="text-brand-text/40 transition-colors hover:text-brand-primary"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {initialQuery && (
        <p className="text-xs text-brand-text/60">
          {isAr
            ? `${resultCount} نتيجة لـ «${initialQuery}»`
            : `${resultCount} result${resultCount === 1 ? "" : "s"} for “${initialQuery}”`}
        </p>
      )}
    </div>
  );
}
