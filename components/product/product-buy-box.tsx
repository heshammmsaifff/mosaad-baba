"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import Swal from "sweetalert2";
import { useCart } from "@/components/cart/cart-provider";
import type { ProductVariantGroup } from "@/lib/catalog";
import {
  chooseVariantsMessage,
  initialVariantChoice,
  missingVariants,
  parseVariants,
  variantGroupName,
  variantSummaryOf,
} from "@/lib/product-card";

export type BuyBoxDict = {
  quantity: string;
  addToCart: string;
  outOfStock: string;
};

export function ProductBuyBox({
  product,
  variants,
  inStock,
  locale = "ar",
  dict,
}: {
  product: { id: string; slug: string; name: string; price: number; image?: string; is_b2g1?: boolean };
  variants?: ProductVariantGroup[] | null;
  inStock: boolean;
  locale?: string;
  dict: BuyBoxDict;
}) {
  const { add, open } = useCart();
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const isAr = locale === "ar";

  const groups = parseVariants(variants);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() =>
    initialVariantChoice(groups, isAr),
  );
  const [showMissing, setShowMissing] = useState(false);
  const missing = missingVariants(groups, selectedVariants, isAr);
  const variantSummary = variantSummaryOf(groups, selectedVariants, isAr);

  const onAdd = () => {
    if (missing.length > 0) {
      setShowMissing(true);
      return;
    }
    setLoading(true);
    setTimeout(() => {
      // If variants are selected, include in item name & composite id
      const finalItem = {
        ...product,
        id: variantSummary ? `${product.id}__${encodeURIComponent(variantSummary)}` : product.id,
        name: variantSummary ? `${product.name} (${variantSummary})` : product.name,
        is_b2g1: product.is_b2g1,
      };

      add(finalItem, qty);
      setLoading(false);
      open();

      const isArabic = /[\u0600-\u06FF]/.test(dict.addToCart);
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: finalItem.name,
        text: isArabic ? "تمت الإضافة إلى السلة بنجاح" : "Added to cart successfully",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        customClass: { popup: "rounded-sharp" },
      });
    }, 400);
  };

  if (!inStock) {
    return (
      <button
        type="button"
        disabled
        className="w-full cursor-not-allowed rounded-sharp bg-brand-text/10 py-3.5 font-medium text-brand-text/50"
      >
        {dict.outOfStock}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* ── Variant Selectors ─────────────────────────────────────── */}
      {groups.length > 0 && (
        <div className="flex flex-col gap-4 rounded-sharp border border-brand-secondary/15 bg-brand-secondary/5 p-4">
          {groups.map((group, gIdx) => {
            const groupName = variantGroupName(group, isAr);
            const currentSelected = selectedVariants[groupName];
            const needsChoice = showMissing && !currentSelected;

            return (
              <div key={gIdx} className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-brand-text">
                    {groupName}:
                  </span>
                  <span className={`font-bold ${needsChoice ? "text-red-600" : currentSelected ? "text-brand-primary" : "text-brand-text/50"}`}>
                    {currentSelected ?? (isAr ? `اختار ${groupName}` : `Choose ${groupName}`)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {group.values.map((val, vIdx) => {
                    const isSelected = currentSelected === val;
                    return (
                      <button
                        key={vIdx}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() =>
                          setSelectedVariants((prev) => ({
                            ...prev,
                            [groupName]: val,
                          }))
                        }
                        className={`rounded-sharp px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          isSelected
                            ? "bg-brand-primary text-white shadow-sm ring-2 ring-brand-primary/30"
                            : `border ${needsChoice ? "border-red-400" : "border-brand-secondary/25"} bg-white text-brand-text hover:border-brand-primary hover:text-brand-primary`
                        }`}
                      >
                        {val}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showMissing && missing.length > 0 && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {chooseVariantsMessage(missing, isAr)}
        </p>
      )}

      {/* ── Quantity & Add to Cart ──────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3">
          <span className="text-sm text-brand-text/60">{dict.quantity}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-sharp border border-brand-secondary/25 hover:bg-brand-secondary/10"
            >
              <Minus size={16} />
            </button>
            <span className="w-8 text-center font-mono">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-sharp border border-brand-secondary/25 hover:bg-brand-secondary/10"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onAdd}
          disabled={loading}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-sharp bg-brand-primary px-6 py-3.5 font-medium text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60"
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-brand-bg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {dict.addToCart}
            </>
          ) : (
            <>
              <ShoppingBag size={18} />
              {dict.addToCart}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
