"use client";

import Link from "@/components/market/market-link";
import { useState } from "react";
import Swal from "sweetalert2";
import { Flame, Gift, Layers, ShoppingBag } from "lucide-react";
import { ProductQuickSelectModal } from "@/components/product/product-quick-select-modal";
import { useCart } from "@/components/cart/cart-provider";
import { SafeImage } from "@/components/safe-image";
import { StarRating } from "@/components/star-rating";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { parseVariants, type ProductCardDict, type ProductCardData } from "@/lib/product-card";

export type { ProductCardDict, ProductCardData };

export function ProductCard({
  product,
  dict,
  layout = "grid",
}: {
  product: ProductCardData;
  dict: ProductCardDict;
  layout?: "grid" | "list";
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showQuickSelect, setShowQuickSelect] = useState(false);
  const isList = layout === "list";
  const isAr = /[؀-ۿ]/.test(dict.addToCart);

  const validVariants = parseVariants(product.variants);
  const hasVariants = validVariants.length > 0;
  const soldOut = product.stock !== undefined && product.stock <= 0;

  const onAdd = () => {
    if (hasVariants) {
      setShowQuickSelect(true);
      return;
    }

    setLoading(true);
    setTimeout(() => {
      add({
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.image,
        is_b2g1: product.isB2G1,
      });
      setLoading(false);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);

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

  const discount =
    product.compareAt && product.compareAt > product.price
      ? Math.round((1 - product.price / product.compareAt) * 100)
      : null;

  const media = (
    <div
      className={`relative aspect-square overflow-hidden ${isList ? "w-36 shrink-0" : ""
        }`}
    >
      <SafeImage
        cldWidth={600}
        src={product.image}
        alt={product.alt}
        fill
        sizes={isList ? "144px" : "(max-width: 768px) 50vw, 25vw"}
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      {/* Badges stack: Discount, Best Seller, and B2G1 promo. */}
      {(discount || product.bestSeller || product.isB2G1) && (
        <div className="absolute start-0 top-0 z-10 flex flex-col items-start gap-1">
          {product.isB2G1 && (
            <span className="inline-flex items-center gap-1.5 rounded-e-sharp bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white shadow-md ring-1 ring-emerald-400/30">
              <Gift size={13} className="shrink-0 text-emerald-100" />
              {isAr ? "اشتري 2 + 1 هدية" : "Buy 2 Get 1 Free"}
            </span>
          )}
          {discount && (
            <span className="bg-brand-primary px-2 py-1 font-mono text-xs text-brand-bg">
              -{discount}% {dict.off}
            </span>
          )}
          {product.bestSeller && (
            <span className="inline-flex items-center gap-1 bg-brand-alert px-2 py-1 text-[11px] font-bold text-brand-text shadow-sm">
              <Flame size={11} className="shrink-0" />
              {dict.bestSeller}
            </span>
          )}
        </div>
      )}
      <WishlistButton
        product={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          image: product.image,
        }}
      />
    </div>
  );

  return (
    <div
      className={`group overflow-hidden rounded-sharp bg-white transition-all ${
        product.isB2G1
          ? "border-2 border-emerald-500/40 shadow-xs hover:border-emerald-500 hover:shadow-md"
          : "border border-brand-secondary/15 hover:border-brand-secondary/40"
      } ${isList ? "flex" : "flex flex-col"}`}
    >
      {product.href ? (
        <Link href={product.href} aria-label={product.name}>
          {media}
        </Link>
      ) : (
        media
      )}

      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.isB2G1 && (
          <div className="flex w-fit items-center gap-1.5 rounded-sharp border border-emerald-500/25 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
            <Gift size={12} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{isAr ? "عرض 2 + 1 هدية" : "Buy 2 Get 1 Free Offer"}</span>
          </div>
        )}
        <h3 className="line-clamp-1 font-medium text-brand-text">
          {product.href ? (
            <Link href={product.href} className="hover:text-brand-primary">
              {product.name}
            </Link>
          ) : (
            product.name
          )}
        </h3>
        {product.rating && (
          <StarRating value={product.rating.avg} count={product.rating.count} size={13} />
        )}
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-brand-primary">
            {product.price.toLocaleString()} {dict.currency}
          </span>
          {product.compareAt && product.compareAt > product.price && (
            <span className="text-sm text-brand-text/40 line-through">
              {product.compareAt.toLocaleString()} {dict.currency}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={loading || added || soldOut}
          className={`rounded-sharp bg-brand-secondary py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary disabled:opacity-60 flex items-center justify-center gap-2 ${isList ? "mt-2 self-start px-6" : "mt-auto"
            }`}
        >
          {loading ? (
            <>
              <svg className="animate-spin h-4 w-4 text-brand-bg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {dict.addToCart}
            </>
          ) : soldOut ? (
            isAr ? "نفدت الكمية" : "Out of stock"
          ) : added ? (
            dict.added
          ) : (
            <>
              {hasVariants ? (
                <Layers size={14} className="shrink-0 opacity-80" />
              ) : (
                <ShoppingBag size={14} className="shrink-0 opacity-80" />
              )}
              {dict.addToCart}
            </>
          )}
        </button>
      </div>

      {hasVariants && (
        <ProductQuickSelectModal
          product={{ ...product, variants: validVariants }}
          dict={dict}
          isOpen={showQuickSelect}
          onClose={() => setShowQuickSelect(false)}
          isAr={isAr}
        />
      )}
    </div>
  );
}
