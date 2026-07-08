"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import Swal from "sweetalert2";
import { useCart } from "@/components/cart/cart-provider";

export type BuyBoxDict = {
  quantity: string;
  addToCart: string;
  outOfStock: string;
};

export function ProductBuyBox({
  product,
  inStock,
  dict,
}: {
  product: { id: string; slug: string; name: string; price: number; image?: string };
  inStock: boolean;
  dict: BuyBoxDict;
}) {
  const { add, open } = useCart();
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);

  const onAdd = () => {
    setLoading(true);
    setTimeout(() => {
      add(product, qty);
      setLoading(false);
      open();

      const isAr = /[\u0600-\u06FF]/.test(dict.addToCart);
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: product.name,
        text: isAr ? "تمت الإضافة إلى السلة بنجاح" : "Added to cart successfully",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        customClass: { popup: "rounded-sharp" },
      });
    }, 600);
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
  );
}
