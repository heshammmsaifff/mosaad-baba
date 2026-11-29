"use client";

import { useEffect, useState } from "react";
import Link from "@/components/market/market-link";
import { Heart } from "lucide-react";
import { useWishlist } from "./wishlist-provider";
import { ProductCard, type ProductCardData, type ProductCardDict } from "@/components/product-card";
import { getProductCardsByIds } from "@/lib/catalog-actions";
import type { Locale } from "@/i18n/config";

export type WishlistDict = {
  title: string;
  empty: string;
  browse: string;
};

export function WishlistView({
  locale,
  dict,
  productDict,
}: {
  locale: Locale;
  dict: WishlistDict;
  productDict: ProductCardDict;
}) {
  const { items } = useWishlist();
  const [cards, setCards] = useState<ProductCardData[]>([]);
  const ids = items.map((item) => item.id).join(",");

  // Saved items hold old prices and no variants, so show live product data.
  useEffect(() => {
    if (!ids) return;
    getProductCardsByIds(ids.split(","), locale).then(setCards).catch(() => {});
  }, [ids, locale]);

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <Heart size={40} className="mx-auto text-brand-secondary/30" />
        <p className="mt-5 text-brand-text/60">{dict.empty}</p>
        <Link
          href={`/${locale}/shop`}
          className="mt-6 inline-block rounded-sharp bg-brand-primary px-6 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
        >
          {dict.browse}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
      {cards
        .filter((card) => items.some((item) => item.id === card.id))
        .map((card) => (
          <ProductCard key={card.id} dict={productDict} product={card} />
        ))}
    </div>
  );
}
