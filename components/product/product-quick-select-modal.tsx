"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/market/market-link";
import { X, Minus, Plus, ShoppingBag, Gift } from "lucide-react";
import Swal from "sweetalert2";
import { SafeImage } from "@/components/safe-image";
import { useCart } from "@/components/cart/cart-provider";
import type { ProductCardData, ProductCardDict } from "@/components/product-card";
import {
  chooseVariantsMessage,
  initialVariantChoice,
  missingVariants,
  variantGroupName,
  variantSummaryOf,
} from "@/lib/product-card";

export function ProductQuickSelectModal({
  product,
  dict,
  isOpen,
  onClose,
  isAr = true,
}: {
  product: ProductCardData;
  dict: ProductCardDict;
  isOpen: boolean;
  onClose: () => void;
  isAr?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const { add, open: openCart } = useCart();
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const variants = product.variants ?? [];
  const maxQty = product.stock ?? Infinity;

  // State for selected variant for each group
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [showMissing, setShowMissing] = useState(false);

  // Reset & initialize when modal opens
  useEffect(() => {
    if (isOpen) {
      setQty(1);
      setShowMissing(false);
      setSelectedVariants(initialVariantChoice(variants, isAr));
    }
    // Only reset on open; `variants` is rebuilt every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Lock body scroll and handle Escape
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  const missing = missingVariants(variants, selectedVariants, isAr);
  const variantSummary = variantSummaryOf(variants, selectedVariants, isAr);

  const onAdd = () => {
    if (missing.length > 0) {
      setShowMissing(true);
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const finalItem = {
        id: variantSummary ? `${product.id}__${encodeURIComponent(variantSummary)}` : product.id,
        slug: product.slug,
        name: variantSummary ? `${product.name} (${variantSummary})` : product.name,
        price: product.price,
        image: product.image,
        is_b2g1: product.isB2G1,
      };

      add(finalItem, qty);
      setLoading(false);
      onClose();
      openCart();

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: finalItem.name,
        text: isAr ? "تمت الإضافة إلى السلة بنجاح" : "Added to cart successfully",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        customClass: { popup: "rounded-sharp" },
      });
    }, 400);
  };

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-brand-text/50 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative z-10 w-full max-w-lg rounded-t-2xl sm:rounded-sharp bg-white p-5 sm:p-6 shadow-2xl transition-all max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-brand-secondary/15 pb-4">
          <div className="flex gap-3 min-w-0">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15">
              <SafeImage
                cldWidth={200}
                src={product.image}
                alt={product.alt}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="font-semibold text-sm sm:text-base text-brand-text truncate">
                {product.name}
              </h3>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-bold text-brand-primary text-base">
                  {product.price.toLocaleString()} {dict.currency}
                </span>
                {product.compareAt && product.compareAt > product.price && (
                  <span className="text-xs text-brand-text/40 line-through">
                    {product.compareAt.toLocaleString()} {dict.currency}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-brand-text/50 hover:bg-brand-secondary/10 hover:text-brand-primary transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Promotion Callout */}
        {product.isB2G1 && (
          <div className="mt-4 rounded-sharp border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-300 flex items-start gap-2.5">
            <Gift size={18} className="shrink-0 text-emerald-600 mt-0.5" />
            <div>
              <p className="font-bold text-sm text-emerald-800 dark:text-emerald-300">
                {isAr ? "عرض خاص: اشتري 2 + 1 هدية" : "Special Offer: Buy 2 Get 1 Free"}
              </p>
              <p className="text-emerald-700 dark:text-emerald-400 mt-0.5 text-xs">
                {isAr
                  ? "أضف أي 3 قطع من هذا المنتج (يمكنك اختيار مقاسات وألوان مختلفة) وستحصل على القطعة الثالثة مجاناً!"
                  : "Add any 3 pieces of this product (you can mix sizes and colors) and get the 3rd piece for free!"}
              </p>
            </div>
          </div>
        )}

        {/* Variants Selection */}
        <div className="mt-4 flex flex-col gap-4">
          {variants.map((group, gIdx) => {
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
                        className={`min-h-[44px] min-w-[44px] rounded-sharp px-3.5 py-2 text-xs font-semibold transition-all ${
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

          {/* Quantity Selector */}
          <div className="flex items-center justify-between border-t border-brand-secondary/10 pt-4">
            <span className="text-xs font-semibold text-brand-text">
              {isAr ? "الكمية:" : "Quantity:"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-sharp border border-brand-secondary/25 hover:bg-brand-secondary/10"
              >
                <Minus size={14} />
              </button>
              <span className="w-8 text-center font-mono text-sm">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                disabled={qty >= maxQty}
                className="flex h-9 w-9 items-center justify-center rounded-sharp border border-brand-secondary/25 hover:bg-brand-secondary/10 disabled:opacity-40"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6 flex flex-col gap-2">
          {showMissing && missing.length > 0 && (
            <p role="alert" className="text-sm font-semibold text-red-600">
              {chooseVariantsMessage(missing, isAr)}
            </p>
          )}
          <button
            type="button"
            onClick={onAdd}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-sharp bg-brand-primary py-3.5 text-sm font-semibold text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-brand-bg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {dict.addToCart}
              </span>
            ) : (
              <>
                <ShoppingBag size={16} />
                {dict.addToCart}
              </>
            )}
          </button>

          {product.href && (
            <Link
              href={product.href}
              onClick={onClose}
              className="text-center text-xs text-brand-secondary hover:text-brand-primary hover:underline transition-colors py-1"
            >
              {isAr ? "عرض صفحة المنتج والمزيد من التفاصيل" : "View full product details"}
            </Link>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
