"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type { CategoryRow } from "@/lib/catalog";
import type { SellerFilterOption } from "@/lib/sellers";

export function ProductFilterBar({
  locale,
  categories = [],
  currentCategory = "",
  sellers = [],
  currentOwner = "all",
  isAdmin = false,
}: {
  locale: string;
  categories?: CategoryRow[];
  currentCategory?: string;
  sellers?: SellerFilterOption[];
  currentOwner?: string;
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const basePath = `/${locale}/dashboard/products`;
  const isAr = locale === "ar";

  const setFilter = (updates: { owner?: string | null; category?: string | null }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.owner !== undefined) {
      if (updates.owner && updates.owner !== "all") params.set("owner", updates.owner);
      else params.delete("owner");
    }
    if (updates.category !== undefined) {
      if (updates.category) params.set("category", updates.category);
      else params.delete("category");
    }
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const clearAll = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("owner");
    params.delete("category");
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const hasActiveFilter = (isAdmin && currentOwner !== "all") || Boolean(currentCategory);

  const filterBtn = (active: boolean) =>
    `rounded-sharp px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-brand-primary text-brand-bg"
        : "border border-brand-secondary/25 bg-white text-brand-text hover:bg-brand-secondary/10"
    }`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Category selector */}
      {categories.length > 0 && (
        <div className="relative inline-flex items-center">
          <select
            value={currentCategory || ""}
            onChange={(e) => setFilter({ category: e.target.value || null })}
            aria-label={isAr ? "فلترة حسب القسم" : "Filter by category"}
            className={`cursor-pointer appearance-none rounded-sharp border px-3 py-1.5 pe-8 text-sm outline-none transition-colors ${
              currentCategory
                ? "border-brand-primary bg-brand-primary/5 font-semibold text-brand-primary"
                : "border-brand-secondary/25 bg-white text-brand-text hover:border-brand-secondary/50 focus:border-brand-primary"
            }`}
          >
            <option value="">{isAr ? "كل الأقسام" : "All Categories"}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {isAr ? c.name_ar : c.name_en}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className={`pointer-events-none absolute end-2.5 transition-colors ${
              currentCategory ? "text-brand-primary" : "text-brand-text/40"
            }`}
          />
        </div>
      )}

      {/* Admin owner options */}
      {isAdmin && (
        <>
          <div className="hidden h-5 w-[1px] bg-brand-secondary/20 sm:block" />
          <button
            type="button"
            onClick={() => setFilter({ owner: "all" })}
            className={filterBtn(currentOwner === "all")}
          >
            {isAr ? "كل المنتجات" : "All Products"}
          </button>
          <button
            type="button"
            onClick={() => setFilter({ owner: "store" })}
            className={filterBtn(currentOwner === "store")}
          >
            {isAr ? "منتجات مسعد بابا" : "Store Products"}
          </button>
          {sellers.length > 0 && (
            <div className="relative inline-flex items-center">
              <select
                value={currentOwner !== "all" && currentOwner !== "store" ? currentOwner : ""}
                onChange={(e) => setFilter({ owner: e.target.value || null })}
                aria-label={isAr ? "منتجات تاجر" : "Seller products"}
                className={`cursor-pointer appearance-none rounded-sharp border px-3 py-1.5 pe-8 text-sm outline-none transition-colors ${
                  currentOwner !== "all" && currentOwner !== "store"
                    ? "border-brand-primary bg-brand-primary/5 font-semibold text-brand-primary"
                    : "border-brand-secondary/25 bg-white text-brand-text hover:border-brand-secondary/50 focus:border-brand-primary"
                }`}
              >
                <option value="">{isAr ? "منتجات تاجر..." : "Seller products..."}</option>
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name ?? s.id.slice(0, 8)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute end-2.5 text-brand-text/40"
              />
            </div>
          )}
        </>
      )}

      {/* Clear filter button */}
      {hasActiveFilter && (
        <button
          type="button"
          onClick={clearAll}
          className="text-xs font-medium text-brand-primary transition-colors hover:underline"
        >
          {isAr ? "مسح الفلاتر" : "Clear filters"}
        </button>
      )}
    </div>
  );
}
