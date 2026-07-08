"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { LayoutGrid, List } from "lucide-react";

export type ShopToolbarDict = {
  sortNewest: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  grid: string;
  list: string;
};

export function ShopToolbar({ dict }: { dict: ShopToolbarDict }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const view = sp.get("view") === "list" ? "list" : "grid";
  const sort = sp.get("sort") ?? "newest";

  const setParam = (key: string, value: string) => {
    const p = new URLSearchParams(sp.toString());
    p.set(key, value);
    router.push(`${pathname}?${p.toString()}`);
  };

  const toggleBtn = (active: boolean) =>
    `flex h-9 w-9 items-center justify-center rounded-sharp border transition-colors ${
      active
        ? "border-brand-primary bg-brand-primary text-brand-bg"
        : "border-brand-secondary/25 text-brand-text hover:border-brand-primary"
    }`;

  return (
    <div className="flex items-center justify-between gap-4">
      <select
        value={sort}
        onChange={(e) => setParam("sort", e.target.value)}
        className="rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-sm outline-none focus:border-brand-primary"
      >
        <option value="newest">{dict.sortNewest}</option>
        <option value="price_asc">{dict.sortPriceAsc}</option>
        <option value="price_desc">{dict.sortPriceDesc}</option>
      </select>

      <div className="flex gap-2">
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
  );
}
