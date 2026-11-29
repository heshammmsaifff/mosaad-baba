"use client";

import Link from "@/components/market/market-link";
import { useRouter } from "next/navigation";
import { SafeImage } from "@/components/safe-image";
import Swal from "sweetalert2";
import { Gift, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";

import { createClient } from "@/lib/supabase/client";

export type CartDict = {
  title: string;
  empty: string;
  total: string;
  remove: string;
  checkout: string;
  continue: string;
};

export function CartView({
  locale,
  dict,
  currency,
  onClose,
  isLoggedIn: initialIsLoggedIn,
}: {
  locale: string;
  dict: CartDict;
  currency: string;
  onClose?: () => void;
  isLoggedIn?: boolean;
}) {
  const { items, setQty, remove, total, subtotal, b2g1Discount, promos } = useCart();
  const isAr = locale === "ar";
  const router = useRouter();

  const handleCheckout = async () => {
    let loggedIn = initialIsLoggedIn;
    if (loggedIn === undefined) {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      loggedIn = Boolean(data.user);
    }

    if (loggedIn) {
      router.push(`/${locale}/checkout`);
      if (onClose) onClose();
    } else {
      Swal.fire({
        title: locale === "ar" ? "تنبيه: الشراء كزائر" : "Attention: Guest Checkout",
        text: locale === "ar"
          ? "أنت تقوم بإتمام الشراء كزائر. لن تتمكن من تتبع حالة طلبك عبر الموقع مباشرة (ستحتاج للتواصل مع الدعم الفني). يمكنك إنشاء حساب لتتبع الطلب من حسابك الشخصي بسهولة."
          : "You are checking out as a guest. You won't be able to track your order status online (you'll need to contact support). Create an account to easily track your order.",
        icon: "info",
        showCancelButton: true,
        confirmButtonText: locale === "ar" ? "المتابعة كزائر" : "Proceed as Guest",
        cancelButtonText: locale === "ar" ? "تسجيل الدخول / إنشاء حساب" : "Login / Create Account",
        confirmButtonColor: "#1F4E5B", // secondary
        cancelButtonColor: "#c85a32", // primary
        reverseButtons: true,
        customClass: { popup: "rounded-sharp" },
      }).then((result) => {
        if (result.isConfirmed) {
          router.push(`/${locale}/checkout`);
          if (onClose) onClose();
        } else if (result.dismiss === Swal.DismissReason.cancel) {
          router.push(`/${locale}/auth/login`);
          if (onClose) onClose();
        }
      });
    }
  };

  if (!items.length) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p className="text-brand-text/60">{dict.empty}</p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
          >
            {dict.continue}
          </button>
        ) : (
          <Link
            href={`/${locale}`}
            className="rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
          >
            {dict.continue}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* ── B2G1 Promotion Prompts & Badges ── */}
      {promos.length > 0 && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/25 rounded-sharp flex flex-col gap-2 text-xs">
          {promos.map((p) => (
            <div key={p.baseId} className="flex items-center gap-1.5 text-emerald-950">
              <Gift size={16} className="shrink-0 text-emerald-600" />
              {p.freeCount > 0 ? (
                <span>
                  <strong>{isAr ? "تم تطبيق العرض!" : "Offer Applied!"}</strong>{" "}
                  {isAr
                    ? `حصلت على ${p.freeCount} قطعة مجانية من ${p.name}`
                    : `You got ${p.freeCount} free unit(s) of ${p.name}`}
                </span>
              ) : (
                <span>
                  {isAr
                    ? `أضف ${p.remainingForNextFree} ${p.remainingForNextFree === 1 ? "قطعة أخرى" : "قطعتين"} من ${p.name} لتحصل على الثالثة مجاناً!`
                    : `Add ${p.remainingForNextFree} more of ${p.name} to get the 3rd free!`}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-4 py-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15">
              <SafeImage
              cldWidth={200}
                src={it.image}
                alt={it.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </div>
            <div className="flex-1">
              <p className="font-medium text-brand-text">{it.name}</p>
              <p className="text-sm text-brand-primary">
                {it.price.toLocaleString()} {currency}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty(it.id, it.qty - 1)}
                className="flex h-7 w-7 items-center justify-center rounded-sharp border border-brand-secondary/20 hover:bg-brand-secondary/10"
              >
                <Minus size={14} />
              </button>
              <span className="w-6 text-center font-mono">{it.qty}</span>
              <button
                type="button"
                onClick={() => setQty(it.id, it.qty + 1)}
                className="flex h-7 w-7 items-center justify-center rounded-sharp border border-brand-secondary/20 hover:bg-brand-secondary/10"
              >
                <Plus size={14} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => remove(it.id)}
              aria-label={dict.remove}
              className="text-brand-text/40 transition-colors hover:text-red-500"
            >
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>

      {b2g1Discount > 0 ? (
        <div className="flex flex-col gap-1.5 border-t border-brand-secondary/15 pt-3 text-sm">
          <div className="flex items-center justify-between text-brand-text/70">
            <span>{isAr ? "المجموع الفرعي" : "Subtotal"}</span>
            <span>{subtotal.toLocaleString()} {currency}</span>
          </div>
          <div className="flex items-center justify-between font-medium text-emerald-800">
            <span>{isAr ? "خصم عرض (2+1 هدية)" : "B2G1 Offer Discount"}</span>
            <span>-{b2g1Discount.toLocaleString()} {currency}</span>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-brand-secondary/10 text-base">
            <span className="font-semibold text-brand-text">{dict.total}</span>
            <span className="text-xl font-bold text-brand-primary">
              {total.toLocaleString()} {currency}
            </span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold text-brand-text">{dict.total}</span>
          <span className="text-xl font-bold text-brand-primary">
            {total.toLocaleString()} {currency}
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleCheckout}
        className="rounded-sharp bg-brand-primary py-3 font-medium text-brand-bg transition-colors hover:bg-brand-secondary text-center w-full"
      >
        {dict.checkout}
      </button>
    </div>
  );
}
