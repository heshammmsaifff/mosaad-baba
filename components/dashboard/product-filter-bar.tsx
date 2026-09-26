"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { SellerFilterOption } from "@/lib/sellers";

export function ProductFilterBar({
  locale,
  sellers,
  currentOwner,
}: {
  locale: string;
  sellers: SellerFilterOption[];
  currentOwner: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const basePath = `/${locale}/dashboard/products`;
  const isAr = locale === "ar";

  /** Keep the active search term when the owner filter changes; go back to page 1. */
  const go = (owner?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (owner) params.set("owner", owner);
    else params.delete("owner");
    params.delete("page");
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const filterBtn = (active: boolean) =>
    `rounded-sharp px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-brand-primary text-brand-bg"
        : "border border-brand-secondary/25 text-brand-text hover:bg-brand-secondary/10"
    }`;

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => go()}
        className={filterBtn(currentOwner === "all")}
      >
        {isAr ? "كل المنتجات" : "All Products"}
      </button>
      <button
        type="button"
        onClick={() => go("store")}
        className={filterBtn(currentOwner === "store")}
      >
        {isAr ? "منتجات مسعد بابا" : "Store Products"}
      </button>
      {sellers.length > 0 && (
        <select
          value={currentOwner !== "all" && currentOwner !== "store" ? currentOwner : ""}
          onChange={(e) => {
            if (e.target.value) go(e.target.value);
          }}
          className="cursor-pointer appearance-none rounded-sharp border border-brand-secondary/25 bg-white px-3 py-1.5 pe-8 text-sm text-brand-text outline-none focus:border-brand-primary"
        >
          <option value="">
            {isAr ? "منتجات تاجر..." : "Seller products..."}
          </option>
          {sellers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name ?? s.id.slice(0, 8)}
            </option>
          ))}
        </select>
      )}
      {currentOwner !== "all" && (
        <button
          type="button"
          onClick={() => go()}
          className="text-xs text-brand-primary hover:underline"
        >
          {isAr ? "مسح الفلتر" : "Clear filter"}
        </button>
      )}
    </div>
  );
}
