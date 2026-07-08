"use client";

import { Heart } from "lucide-react";
import { useWishlist, type WishlistItem } from "./wishlist-provider";

/** Heart toggle — overlay style for product cards, inline for detail pages. */
export function WishlistButton({
  product,
  variant = "overlay",
}: {
  product: WishlistItem;
  variant?: "overlay" | "inline";
}) {
  const { has, toggle } = useWishlist();
  const active = has(product.id);

  const base =
    variant === "overlay"
      ? "absolute end-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-sharp bg-white/90 shadow-sm backdrop-blur-sm"
      : "inline-flex h-10 w-10 items-center justify-center rounded-sharp border border-brand-secondary/25 bg-white";

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label="Wishlist"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(product);
      }}
      className={`${base} transition-colors hover:text-brand-primary ${
        active ? "text-brand-primary" : "text-brand-text/50"
      }`}
    >
      <Heart
        size={variant === "overlay" ? 16 : 19}
        strokeWidth={2}
        fill={active ? "currentColor" : "none"}
      />
    </button>
  );
}
