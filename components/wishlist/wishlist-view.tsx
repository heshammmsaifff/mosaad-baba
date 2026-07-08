"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useWishlist } from "./wishlist-provider";
import { useCart } from "@/components/cart/cart-provider";

export type WishlistDict = {
  title: string;
  empty: string;
  browse: string;
  addToCart: string;
  remove: string;
  currency: string;
};

export function WishlistView({
  locale,
  dict,
}: {
  locale: string;
  dict: WishlistDict;
}) {
  const { items, remove } = useWishlist();
  const { add, open } = useCart();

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
      {items.map((item) => (
        <div
          key={item.id}
          className="group flex flex-col overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white"
        >
          <Link
            href={`/${locale}/product/${item.slug}`}
            className="relative block aspect-square overflow-hidden"
            aria-label={item.name}
          >
            {item.image && (
              <Image
                src={item.image}
                alt={item.name}
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            )}
          </Link>
          <div className="flex flex-1 flex-col gap-2 p-4">
            <h3 className="line-clamp-1 font-medium text-brand-text">
              <Link
                href={`/${locale}/product/${item.slug}`}
                className="hover:text-brand-primary"
              >
                {item.name}
              </Link>
            </h3>
            <span className="font-bold text-brand-primary">
              {item.price.toLocaleString()} {dict.currency}
            </span>
            <div className="mt-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  add({
                    id: item.id,
                    slug: item.slug,
                    name: item.name,
                    price: item.price,
                    image: item.image,
                  });
                  open();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-sharp bg-brand-secondary py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
              >
                <ShoppingBag size={15} />
                {dict.addToCart}
              </button>
              <button
                type="button"
                onClick={() => remove(item.id)}
                aria-label={dict.remove}
                title={dict.remove}
                className="flex h-10 w-10 items-center justify-center rounded-sharp border border-brand-secondary/20 text-brand-text/40 transition-colors hover:border-red-300 hover:text-red-500"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
