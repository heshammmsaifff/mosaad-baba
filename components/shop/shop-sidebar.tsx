"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { StarRating } from "@/components/star-rating";
import type { Category, SubCategoryRow } from "@/lib/catalog";

export type ShopSidebarDict = {
  filters: string;
  allCategories: string;
  price: string;
  min: string;
  max: string;
  apply: string;
  clear: string;
  rating: string;
  andUp: string;
  anyRating: string;
};

const fieldSm =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-2 py-1.5 text-sm outline-none focus:border-brand-primary";

export function ShopSidebar({
  locale,
  categories,
  subcategories,
  dict,
}: {
  locale: string;
  categories: Category[];
  subcategories: SubCategoryRow[];
  dict: ShopSidebarDict;
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const current = sp.get("category") ?? "";

  const update = (mut: (p: URLSearchParams) => void) => {
    const p = new URLSearchParams(sp.toString());
    mut(p);
    const qs = p.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const onPrice = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const mn = String(form.get("min") ?? "").trim();
    const mx = String(form.get("max") ?? "").trim();
    update((p) => {
      mn ? p.set("min", mn) : p.delete("min");
      mx ? p.set("max", mx) : p.delete("max");
    });
  };

  const catBtn = (active: boolean) =>
    `w-full rounded-sharp px-3 py-2 text-start text-sm transition-colors ${
      active
        ? "bg-brand-primary text-brand-bg font-semibold"
        : "text-brand-text hover:bg-brand-secondary/10"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="mb-3 font-semibold text-brand-text">{dict.filters}</h3>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => update((p) => {
              p.delete("category");
              p.delete("subcategory");
            })}
            className={catBtn(current === "")}
          >
            {dict.allCategories}
          </button>
          
          {categories.map((c) => {
            const isCatActive = current === c.slug;
            const subList = subcategories.filter(sub => sub.category_id === c.id);
            return (
              <div key={c.id} className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    update((p) => {
                      p.set("category", c.slug);
                      p.delete("subcategory");
                    })
                  }
                  className={catBtn(isCatActive)}
                >
                  {locale === "ar" ? c.name_ar : c.name_en}
                </button>

                {isCatActive && subList.length > 0 && (
                  <div className="ps-4 flex flex-col gap-0.5 border-s border-brand-secondary/15 ms-3 my-1">
                    {subList.map((sub) => {
                      const isSubActive = sp.get("subcategory") === sub.slug;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            update((p) => {
                              p.set("subcategory", sub.slug);
                            })
                          }
                          className={`w-full rounded-sharp px-2 py-1 text-start text-xs transition-colors ${
                            isSubActive
                              ? "text-brand-primary font-bold"
                              : "text-brand-text/60 hover:text-brand-text hover:bg-brand-secondary/5"
                          }`}
                        >
                          {locale === "ar" ? sub.name_ar : sub.name_en}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <form onSubmit={onPrice}>
        <h3 className="mb-3 font-semibold text-brand-text">{dict.price}</h3>
        <div className="flex items-center gap-2">
          <input
            name="min"
            type="number"
            min="0"
            placeholder={dict.min}
            defaultValue={sp.get("min") ?? ""}
            className={fieldSm}
          />
          <span className="text-brand-text/40">—</span>
          <input
            name="max"
            type="number"
            min="0"
            placeholder={dict.max}
            defaultValue={sp.get("max") ?? ""}
            className={fieldSm}
          />
        </div>
        <button
          type="submit"
          className="mt-3 w-full rounded-sharp bg-brand-secondary py-2 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
        >
          {dict.apply}
        </button>
      </form>

      <div>
        <h3 className="mb-3 font-semibold text-brand-text">{dict.rating}</h3>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => update((p) => p.delete("rating"))}
            className={catBtn(!sp.get("rating"))}
          >
            {dict.anyRating}
          </button>
          {[4, 3, 2].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => update((p) => p.set("rating", String(n)))}
              className={`flex items-center gap-2 ${catBtn(sp.get("rating") === String(n))}`}
            >
              <StarRating value={n} size={13} />
              <span className="text-xs">{dict.andUp}</span>
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => router.push(pathname)}
        className="self-start text-sm text-brand-primary hover:underline"
      >
        {dict.clear}
      </button>
    </div>
  );
}
