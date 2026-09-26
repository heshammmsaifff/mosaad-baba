"use client";

import Link from "next/link";
import { useState } from "react";
import Swal from "sweetalert2";
import { Flame } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { SafeImage } from "@/components/safe-image";
import { StarRating } from "@/components/star-rating";
import { WishlistButton } from "@/components/wishlist/wishlist-button";

export type ProductCardDict = {
  addToCart: string;
  added: string;
  currency: string;
  off: string;
  bestSeller: string;
};

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAt: number | null;
  image?: string;
  alt: string;
  href?: string;
  rating?: { avg: number; count: number };
  /** Staff-curated "best seller" badge. */
  bestSeller?: boolean;
};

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
  const isList = layout === "list";

  const onAdd = () => {
    setLoading(true);
    setTimeout(() => {
      add({
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        image: product.image,
      });
      setLoading(false);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);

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

  const discount =
    product.compareAt && product.compareAt > product.price
      ? Math.round((1 - product.price / product.compareAt) * 100)
      : null;

  const media = (
    <div
      className={`relative aspect-square overflow-hidden ${
        isList ? "w-36 shrink-0" : ""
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
      {/* Badges stack so a discounted best seller shows both. */}
      {(discount || product.bestSeller) && (
        <div className="absolute start-0 top-0 z-10 flex flex-col items-start gap-1">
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
      className={`group overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white ${
        isList ? "flex" : "flex flex-col"
      }`}
    >
      {product.href ? (
        <Link href={product.href} aria-label={product.name}>
          {media}
        </Link>
      ) : (
        media
      )}

      <div className="flex flex-1 flex-col gap-2 p-4">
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
          disabled={loading || added}
          className={`rounded-sharp bg-brand-secondary py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary disabled:opacity-60 flex items-center justify-center gap-2 ${
            isList ? "mt-2 self-start px-6" : "mt-auto"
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
          ) : added ? (
            dict.added
          ) : (
            dict.addToCart
          )}
        </button>
      </div>
    </div>
  );
}
