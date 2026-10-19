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
};

type CartContextValue = {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  count: number;
  total: number;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
};

import { syncCartItems } from "@/lib/catalog-actions";
import * as fbq from "@/lib/fpixel";

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "mb_cart_v1";

function baseProductId(id: string) {
  return id.split("__")[0];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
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

            if (item.price !== nextPrice || item.qty !== nextQty) {
              changed = true;
              return {
                ...item,
                price: nextPrice,
                qty: nextQty,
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
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const loadedItems = JSON.parse(raw) as CartItem[];
        setItems(loadedItems);
        syncCart(loadedItems);
      }
    } catch {
      // ignore corrupt storage
    }
    setLoaded(true);
  }, [syncCart]);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, loaded]);

  // Re-validate when the drawer opens, not on every cart change.
  useEffect(() => {
    if (isOpen && loaded) {
      syncCart(itemsRef.current);
    }
  }, [isOpen, loaded, syncCart]);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    fbq.event("AddToCart", {
      content_name: item.name,
      content_ids: [item.id],
      content_type: "product",
      value: item.price * qty,
      currency: "EGP",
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
  }, []);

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

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  const value = useMemo<CartContextValue>(() => {
    const count = items.reduce((n, i) => n + i.qty, 0);
    const total = items.reduce((s, i) => s + i.price * i.qty, 0);
    return {
      items,
      add,
      remove,
      setQty,
      clear,
      count,
      total,
      isOpen,
      open,
      close,
      toggle,
    };
  }, [items, add, remove, setQty, clear, isOpen, open, close, toggle]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
