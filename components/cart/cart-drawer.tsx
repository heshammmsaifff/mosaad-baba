"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { CartView, type CartDict } from "@/components/cart/cart-view";

export function CartDrawer({
  locale,
  dict,
  currency,
  isLoggedIn = false,
}: {
  locale: string;
  dict: CartDict;
  currency: string;
  isLoggedIn?: boolean;
}) {
  const { isOpen, close } = useCart();

  // Lock body scroll + close on Escape while open.
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, close]);

  return (
    <>
      <div
        aria-hidden
        onClick={close}
        className={`fixed inset-0 z-40 bg-brand-text/40 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.title}
        className={`fixed inset-y-0 end-0 z-50 flex w-full max-w-sm flex-col bg-brand-bg shadow-2xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "translate-x-full rtl:-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-brand-secondary/15 p-4">
          <h2 className="font-arabic text-lg font-bold text-brand-text">
            {dict.title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="text-brand-text/60 transition-colors hover:text-brand-primary"
          >
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <CartView
            locale={locale}
            dict={dict}
            currency={currency}
            onClose={close}
            isLoggedIn={isLoggedIn}
          />
        </div>
      </aside>
    </>
  );
}
