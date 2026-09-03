"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, PackageX } from "lucide-react";
import { ProductCard, type ProductCardData, type ProductCardDict } from "@/components/product-card";
import { fetchMoreCatalogProducts } from "@/lib/catalog-actions";
import type { CatalogFilters } from "@/lib/catalog";
import type { Locale } from "@/i18n/config";

export function ShopInfiniteGrid({
  initialItems,
  initialHasMore,
  filters,
  locale,
  productDict,
  layout = "grid",
  emptyText,
}: {
  initialItems: ProductCardData[];
  initialHasMore: boolean;
  filters: CatalogFilters;
  locale: Locale;
  productDict: ProductCardDict;
  layout?: "grid" | "list";
  emptyText: string;
}) {
  const [items, setItems] = useState<ProductCardData[]>(initialItems);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Sync state if initialItems or filters change from parent SSR navigation
  useEffect(() => {
    setItems(initialItems);
    setHasMore(initialHasMore);
    setPage(1);
    setLoading(false);
  }, [initialItems, initialHasMore]);

  // Load next batch
  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const nextPage = page + 1;
      const res = await fetchMoreCatalogProducts(
        { ...filters, page: nextPage, limit: 24 },
        locale,
      );

      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const newProducts = res.items.filter((p) => !seen.has(p.id));
        return [...prev, ...newProducts];
      });

      setHasMore(res.hasMore);
      setPage(nextPage);
    } catch (err) {
      console.error("[ShopInfiniteGrid] Failed to fetch more products:", err);
    } finally {
      setLoading(false);
    }
  };

  // IntersectionObserver on sentinel
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          loadMore();
        }
      },
      {
        rootMargin: "350px", // Trigger early before user hits the bottom
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loading, page, filters]);

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-secondary/10 text-brand-secondary">
          <PackageX size={28} />
        </div>
        <p className="text-lg font-medium text-brand-text/70">{emptyText}</p>
      </div>
    );
  }

  const isList = layout === "list";

  return (
    <div className="w-full">
      <div
        className={
          isList
            ? "flex flex-col gap-4"
            : "grid grid-cols-2 gap-4 md:grid-cols-3"
        }
      >
        {items.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            dict={productDict}
            layout={layout}
          />
        ))}
      </div>

      {/* Sentinel for infinite scrolling */}
      {hasMore && (
        <div ref={sentinelRef} className="mt-8 flex justify-center py-6">
          {loading && (
            <div className="flex items-center gap-2 rounded-full border border-brand-secondary/20 bg-white/80 px-5 py-2.5 shadow-sm backdrop-blur-sm">
              <Loader2 className="animate-spin text-brand-primary" size={20} />
              <span className="text-sm font-medium text-brand-text/80">
                {locale === "ar"
                  ? "جاري تحميل المزيد من المنتجات..."
                  : "Loading more products..."}
              </span>
            </div>
          )}
        </div>
      )}

      {/* End of list message */}
      {!hasMore && items.length > 0 && (
        <div className="mt-12 text-center text-xs text-brand-text/40">
          {locale === "ar"
            ? "— تم عرض جميع المنتجات —"
            : "— All products loaded —"}
        </div>
      )}
    </div>
  );
}
