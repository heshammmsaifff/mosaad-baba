"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image?: string;
  qty: number;
  is_b2g1?: boolean;
};

type CartContextValue = {
  items: CartItem[];
  /** False until the saved cart has been read from the browser. */
  loaded: boolean;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  /** Re-validate prices, offers and stock against the catalog. */
  refresh: () => void;
  count: number;
  subtotal: number;
  b2g1Discount: number;
  total: number;
  promos: B2G1ProductPromo[];
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
};

import Swal from "sweetalert2";
import { useMarket, useMarketStorageKey } from "@/components/market/market-provider";
import { MARKET_INFO } from "@/lib/market";
import { syncCartItems } from "@/lib/catalog-actions";
import { calculateB2G1Savings, type B2G1ProductPromo } from "@/lib/promotions";
import * as fbq from "@/lib/fpixel";
import * as gtag from "@/lib/gtag";

const CartContext = createContext<CartContextValue | null>(null);
const BASE_STORAGE_KEY = "mb_cart_v1";

function baseProductId(id: string) {
  return id.split("__")[0];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const storageKey = useMarketStorageKey(BASE_STORAGE_KEY);
  const market = useMarket();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const itemsRef = useRef<CartItem[]>([]);
  itemsRef.current = items;

  const syncCart = useCallback(async (currentItems: CartItem[]) => {
    if (!currentItems || !currentItems.length) return;
    // Variant lines use "<productId>__<variant>" ids; the DB only knows the base id.
    const queried = new Set(currentItems.map((item) => baseProductId(item.id)));
    try {
      const latest = await syncCartItems([...queried]);
      if (!latest || !latest.length) return;
      const latestMap = new Map(latest.map((item) => [item.id, item]));

      // Tell the customer instead of letting lines vanish silently.
      const dropped = itemsRef.current.filter((item) => {
        const baseId = baseProductId(item.id);
        if (!queried.has(baseId)) return false;
        const dbItem = latestMap.get(baseId);
        return !dbItem || !dbItem.is_active || dbItem.stock <= 0;
      });
      if (dropped.length) {
        const isAr = document.documentElement.lang === "ar";
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "warning",
          title: isAr ? "تمت إزالة منتجات غير متوفرة من السلة" : "Unavailable items were removed from your cart",
          text: dropped.map((item) => item.name).join("، "),
          showConfirmButton: false,
          timer: 5000,
          timerProgressBar: true,
          customClass: { popup: "rounded-sharp" },
        });
      }

      setItems((prev) => {
        let changed = false;
        const next = prev
          .map((item) => {
            const baseId = baseProductId(item.id);
            // Added while the sync was in flight: leave it alone.
            if (!queried.has(baseId)) return item;
            const dbItem = latestMap.get(baseId);
            if (!dbItem || !dbItem.is_active) {
              changed = true;
              return null;
            }
            const nextPrice = Number(dbItem.price);
            const nextQty = dbItem.stock <= 0 ? 0 : Math.min(item.qty, dbItem.stock);
            const nextB2G1 = !!dbItem.is_b2g1;

            if (item.price !== nextPrice || item.qty !== nextQty || item.is_b2g1 !== nextB2G1) {
              changed = true;
              return {
                ...item,
                price: nextPrice,
                qty: nextQty,
                is_b2g1: nextB2G1,
              };
            }
            return item;
          })
          .filter((item): item is CartItem => item !== null && item.qty > 0);

        if (changed || next.length !== prev.length) {
          return next;
        }
        return prev;
      });
    } catch {
      // Ignore background sync errors
    }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const loadedItems = JSON.parse(raw) as CartItem[];
        setItems(loadedItems);
        syncCart(loadedItems);
      }
    } catch {
      // ignore corrupt storage
    }
    setLoaded(true);
  }, [syncCart, storageKey]);

  useEffect(() => {
    if (loaded) localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items, loaded, storageKey]);

  // Re-validate when the drawer opens, not on every cart change.
  useEffect(() => {
    if (isOpen && loaded) {
      syncCart(itemsRef.current);
    }
  }, [isOpen, loaded, syncCart]);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    fbq.event("AddToCart", {
      content_name: item.name,
      content_ids: [baseProductId(item.id)],
      content_type: "product",
      value: item.price * qty,
      currency: MARKET_INFO[market].currency,
    });
    gtag.track("add_to_cart", {
      value: item.price * qty,
      currency: MARKET_INFO[market].currency,
      items: [{ item_id: baseProductId(item.id), item_name: item.name, price: item.price, quantity: qty }],
    });

    setItems((prev) => {
      const idx = prev.findIndex((p) => p.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty };
        return copy;
      }
      return [...prev, { ...item, qty }];
    });
  }, [market]);

  const remove = useCallback(
    (id: string) => setItems((prev) => prev.filter((p) => p.id !== id)),
    [],
  );

  const setQty = useCallback(
    (id: string, qty: number) =>
      setItems((prev) =>
        qty <= 0
          ? prev.filter((p) => p.id !== id)
          : prev.map((p) => (p.id === id ? { ...p, qty } : p)),
      ),
    [],
  );

  const clear = useCallback(() => setItems([]), []);
  const refresh = useCallback(() => {
    syncCart(itemsRef.current);
  }, [syncCart]);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const { totalDiscount: b2g1Discount, promos } = calculateB2G1Savings(items);
    const total = Math.max(0, subtotal - b2g1Discount);
    return {
      items,
      loaded,
      add,
      remove,
      setQty,
      clear,
      refresh,
      count,
      subtotal,
      b2g1Discount,
      total,
      promos,
      isOpen,
      open,
      close,
      toggle,
    };
  }, [items, loaded, add, remove, setQty, clear, refresh, isOpen, open, close, toggle]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
