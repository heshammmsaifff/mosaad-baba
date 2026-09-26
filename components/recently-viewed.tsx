"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/safe-image";
import { SectionHeading } from "@/components/section-heading";
import * as fbq from "@/lib/fpixel";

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
  useEffect(() => {
    fbq.event("ViewContent", {
      content_name: product.name,
      content_ids: [product.id],
      content_type: "product",
      value: product.price,
      currency: "EGP",
    });

    const list = readRecent().filter((p) => p.id !== product.id);
    list.unshift(product);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
    } catch {
      // storage full/blocked — not worth surfacing
    }
  }, [product]);
  return null;
}

/** "Recently viewed" strip; hides itself when there's no history. */
export function RecentlyViewed({
  locale,
  title,
  currency,
  excludeId,
}: {
  locale: string;
  title: string;
  currency: string;
  excludeId?: string;
}) {
  const [items, setItems] = useState<RecentProduct[]>([]);

  useEffect(() => {
    setItems(readRecent().filter((p) => p.id !== excludeId).slice(0, 4));
  }, [excludeId]);

  if (items.length === 0) return null;

  return (
    <section className="mt-16">
      <SectionHeading title={title} />
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {items.map((p) => (
          <Link
            key={p.id}
            href={`/${locale}/product/${p.slug}`}
            className="group overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white"
          >
            <div className="relative aspect-square overflow-hidden">
              <SafeImage
              cldWidth={400}
                src={p.image}
                alt={p.name}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="flex flex-col gap-1 p-3">
              <span className="line-clamp-1 text-sm font-medium text-brand-text group-hover:text-brand-primary">
                {p.name}
              </span>
              <span className="text-sm font-bold text-brand-primary">
                {p.price.toLocaleString()} {currency}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
