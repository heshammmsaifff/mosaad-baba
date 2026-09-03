"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { LayoutGrid, List, Search, X } from "lucide-react";

export type ShopToolbarDict = {
  sortNewest: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  grid: string;
  list: string;
};

export function ShopToolbar({
  dict,
  locale = "ar",
}: {
  dict: ShopToolbarDict;
  locale?: string;
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const view = sp.get("view") === "list" ? "list" : "grid";
  const sort = sp.get("sort") ?? "newest";
  const initialSearch = sp.get("search") ?? "";

  const [searchTerm, setSearchTerm] = useState(initialSearch);

  // Sync state if URL changes externally (e.g. clear filters)
  useEffect(() => {
    setSearchTerm(sp.get("search") ?? "");
  }, [sp]);

  // Debounced search (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      const currentInUrl = sp.get("search") ?? "";
      const trimmed = searchTerm.trim();

      if (trimmed !== currentInUrl) {
        const p = new URLSearchParams(sp.toString());
        if (trimmed.length > 0) {
          p.set("search", trimmed);
        } else {
          p.delete("search");
        }
        const qs = p.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, pathname, router, sp]);

  const setParam = (key: string, value: string) => {
    const p = new URLSearchParams(sp.toString());
    p.set(key, value);
    router.push(`${pathname}?${p.toString()}`);
  };

  const handleClearSearch = () => {
    setSearchTerm("");
    const p = new URLSearchParams(sp.toString());
    p.delete("search");
    const qs = p.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const toggleBtn = (active: boolean) =>
    `flex h-9 w-9 items-center justify-center rounded-sharp border transition-colors ${
      active
        ? "border-brand-primary bg-brand-primary text-brand-bg"
        : "border-brand-secondary/25 text-brand-text hover:border-brand-primary"
    }`;

  const isAr = locale === "ar";

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Search Input with 300ms Debounce */}
      <div className="relative min-w-[200px] flex-1 max-w-md">
        <Search
          size={16}
          className={`absolute top-1/2 -translate-y-1/2 text-brand-text/40 ${
            isAr ? "right-3" : "left-3"
          }`}
        />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={
            isAr
              ? "ابحث بالاسم أو الوصف..."
              : "Search by name or description..."
          }
          className={`w-full rounded-sharp border border-brand-secondary/25 bg-white py-2 text-sm outline-none transition-colors focus:border-brand-primary ${
            isAr ? "pr-9 pl-8" : "pl-9 pr-8"
          }`}
        />
        {searchTerm && (
          <button
            type="button"
            onClick={handleClearSearch}
            className={`absolute top-1/2 -translate-y-1/2 text-brand-text/40 hover:text-brand-text ${
              isAr ? "left-2.5" : "right-2.5"
            }`}
            aria-label={isAr ? "مسح البحث" : "Clear search"}
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Sort and View Toggle Controls */}
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <select
          value={sort}
          onChange={(e) => setParam("sort", e.target.value)}
          className="rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-sm outline-none focus:border-brand-primary"
          aria-label={isAr ? "الترتيب" : "Sort"}
        >
          <option value="newest">{dict.sortNewest}</option>
          <option value="price_asc">{dict.sortPriceAsc}</option>
          <option value="price_desc">{dict.sortPriceDesc}</option>
        </select>

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setParam("view", "grid")}
            aria-label={dict.grid}
            className={toggleBtn(view === "grid")}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            type="button"
            onClick={() => setParam("view", "list")}
            aria-label={dict.list}
            className={toggleBtn(view === "list")}
          >
            <List size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
