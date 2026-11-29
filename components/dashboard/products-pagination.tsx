"use client";

import Link from "@/components/market/market-link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Page links that preserve the active owner filter and search term. */
export function ProductsPagination({
  locale,
  page,
  totalPages,
  totalCount,
}: {
  locale: string;
  page: number;
  totalPages: number;
  totalCount: number;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isAr = locale === "ar";

  if (totalPages <= 1) return null;

  const href = (target: number) => {
    const params = new URLSearchParams(searchParams.toString());
    if (target <= 1) params.delete("page");
    else params.set("page", String(target));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  // A short window around the current page, always including first and last.
  const windowed = new Set<number>([1, totalPages, page]);
  for (let d = 1; d <= 2; d++) {
    if (page - d >= 1) windowed.add(page - d);
    if (page + d <= totalPages) windowed.add(page + d);
  }
  const pages = [...windowed].sort((a, b) => a - b);

  const btn =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-sharp border px-2.5 text-sm font-medium transition-colors";
  const inactive =
    "border-brand-secondary/25 text-brand-text hover:border-brand-primary hover:text-brand-primary";
  const disabled = "border-brand-secondary/15 text-brand-text/30 pointer-events-none";

  // In RTL the "previous" chevron visually points the other way.
  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <nav
      aria-label={isAr ? "تنقل بين الصفحات" : "Pagination"}
      className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-brand-secondary/10 pt-4"
    >
      <span className="text-xs text-brand-text/60">
        {isAr
          ? `صفحة ${page} من ${totalPages} — ${totalCount} منتج`
          : `Page ${page} of ${totalPages} — ${totalCount} products`}
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href={href(page - 1)}
          aria-label={isAr ? "السابق" : "Previous"}
          className={`${btn} ${page <= 1 ? disabled : inactive}`}
          aria-disabled={page <= 1}
        >
          <PrevIcon size={16} />
        </Link>

        {pages.map((p, i) => {
          const gap = i > 0 && p - pages[i - 1] > 1;
          return (
            <span key={p} className="flex items-center gap-1.5">
              {gap && <span className="px-1 text-brand-text/35">…</span>}
              <Link
                href={href(p)}
                aria-current={p === page ? "page" : undefined}
                className={`${btn} ${
                  p === page
                    ? "border-brand-primary bg-brand-primary text-brand-bg"
                    : inactive
                }`}
              >
                {p}
              </Link>
            </span>
          );
        })}

        <Link
          href={href(page + 1)}
          aria-label={isAr ? "التالي" : "Next"}
          className={`${btn} ${page >= totalPages ? disabled : inactive}`}
          aria-disabled={page >= totalPages}
        >
          <NextIcon size={16} />
        </Link>
      </div>
    </nav>
  );
}
