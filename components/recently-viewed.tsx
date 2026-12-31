"use client";

import { useEffect, useState } from "react";
import { SectionHeading } from "@/components/section-heading";
import {
  ProductCard,
  type ProductCardData,
  type ProductCardDict,
} from "@/components/product-card";
import { getProductCardsByIds } from "@/lib/catalog-actions";
import type { Locale } from "@/i18n/config";
import * as fbq from "@/lib/fpixel";
import * as gtag from "@/lib/gtag";
import { useMarket } from "@/components/market/market-provider";
import { MARKET_INFO } from "@/lib/market";

export type RecentProduct = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
};

const STORAGE_KEY = "mb_recent_v1";
const MAX_ITEMS = 8;

function readRecent(): RecentProduct[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as RecentProduct[]) : [];
  } catch {
    return [];
  }
}

/** Drop on the product page: records the visit, renders nothing. */
export function RecentlyViewedTracker({ product }: { product: RecentProduct }) {
  const market = useMarket();
  useEffect(() => {
    fbq.event("ViewContent", {
      content_name: product.name,
      content_ids: [product.id],
      content_type: "product",
      value: product.price,
      currency: MARKET_INFO[market].currency,
    });
    gtag.track("view_item", {
      value: product.price,
      currency: MARKET_INFO[market].currency,
      items: [{ item_id: product.id, item_name: product.name, price: product.price, quantity: 1 }],
    });

    const list = readRecent().filter((p) => p.id !== product.id);
    list.unshift(product);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
    } catch {
      // storage full/blocked — not worth surfacing
    }
  }, [product, market]);
  return null;
}

/** "Recently viewed" strip; renders the exact same ProductCard as the rest of the store. */
export function RecentlyViewed({
  locale,
  title,
  productDict,
  excludeId,
}: {
  locale: Locale;
  title: string;
  productDict: ProductCardDict;
  excludeId?: string;
}) {
  const [items, setItems] = useState<ProductCardData[]>([]);

  useEffect(() => {
    // History holds old prices and no variants, so show live product data.
    const ids = readRecent()
      .filter((p) => p.id !== excludeId)
      .slice(0, 4)
      .map((p) => p.id);
    getProductCardsByIds(ids, locale).then(setItems).catch(() => {});
  }, [excludeId, locale]);

  if (items.length === 0) return null;

  return (
    <section className="mt-16">
      <SectionHeading title={title} />
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((p) => (
          <ProductCard
            key={p.id}
            dict={productDict}
            product={p}
          />
        ))}
      </div>
    </section>
  );
}
