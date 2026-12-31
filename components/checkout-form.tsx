"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "@/components/market/market-link";
import { SafeImage } from "@/components/safe-image";
import Swal from "sweetalert2";
import { useCart } from "@/components/cart/cart-provider";
import { placeOrder, verifyCouponCode, type FormState, type VerifyResult } from "@/lib/catalog-actions";
import { regionsFor, shippingFee } from "@/lib/shipping";
import { getBostaDistricts } from "@/lib/bosta-actions";
import type { BostaDistrict } from "@/lib/bosta";
import { useCurrency, useMarket } from "@/components/market/market-provider";
import { MARKET_INFO } from "@/lib/market";
import * as fbq from "@/lib/fpixel";
import * as gtag from "@/lib/gtag";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-4 py-3 text-brand-text outline-none focus:border-brand-primary transition-colors";

/** Digits with country code, as Meta matches phones (the pixel hashes it). */
function normalizePhoneForPixel(phone: string, market: string): string {
  let d = phone.replace(/\D/g, "").replace(/^00/, "");
  if (market === "sa") {
    if (d.startsWith("05")) d = `966${d.slice(1)}`;
  } else if (d.startsWith("01")) {
    d = `20${d.slice(1)}`;
  }
  return d;
}

export function CheckoutForm({
  locale,
  dict,
  initialUser,
  paymentsEnabled = false,
}: {
  locale: string;
  dict: {
    title: string;
    subtitle: string;
    fullName: string;
    phone: string;
    email: string;
    city: string;
    address: string;
    submit: string;
    submitting: string;
    orderSummary: string;
    total: string;
    emptyCart: string;
    successTitle: string;
    successText: string;
    errorTitle: string;
    errorText: string;
    couponCode?: string;
    couponApply?: string;
    couponPlaceholder?: string;
    discountLabel?: string;
    couponApplied?: string;
    couponInvalid?: string;
    paymentMethod?: string;
    codOnly?: string;
    visaSoon?: string;
    payCard?: string;
    payCardHint?: string;
    redirecting?: string;
    subtotal?: string;
    shipping?: string;
    freeShipping?: string;
    selectGovernorate?: string;
  };
  initialUser?: {
    fullName?: string;
    phone?: string;
    email?: string;
    city?: string;
  };
  /** True only when PAYMENTS_ENABLED + Kashier keys are configured. */
  paymentsEnabled?: boolean;
}) {
  const { items, loaded, total, subtotal: rawSubtotal, b2g1Discount, clear, refresh } = useCart();
  const market = useMarket();
  const currency = useCurrency(locale);
  const regions = regionsFor(market);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    placeOrder,
    {},
  );

  // Coupon states
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [verifiedCoupon, setVerifiedCoupon] = useState<VerifyResult | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [gov, setGov] = useState("");
  // Bosta districts for the chosen governorate (Egypt). If the list can't be
  // loaded, checkout still works and the order is shipped by hand.
  const [districts, setDistricts] = useState<BostaDistrict[]>([]);
  const [districtsLoading, setDistrictsLoading] = useState(false);
  const [districtId, setDistrictId] = useState("");

  useEffect(() => {
    setDistrictId("");
    setDistricts([]);
    if (market !== "eg" || !gov) return;
    let cancelled = false;
    setDistrictsLoading(true);
    getBostaDistricts(gov)
      .then((list) => !cancelled && setDistricts(list))
      .catch(() => {})
      .finally(() => !cancelled && setDistrictsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [gov, market]);
  const [payMethod, setPayMethod] = useState<"cod" | "card">("cod");

  // Report the start of checkout once. The cart is read from the browser after
  // the first render, so on a direct visit or a refresh it is empty at mount:
  // wait for it, or the event is never sent.
  const startReported = useRef(false);
  useEffect(() => {
    if (!loaded || !items.length || startReported.current) return;
    startReported.current = true;
    refresh();
    const currency = MARKET_INFO[market].currency;
    fbq.event("InitiateCheckout", {
      content_type: "product",
      contents: items.map((i) => ({ id: i.id.split("__")[0], quantity: i.qty })),
      value: total,
      currency,
      num_items: items.reduce((n, i) => n + i.qty, 0),
    });
    gtag.track("begin_checkout", {
      value: total,
      currency,
      items: items.map((i) => ({ item_id: i.id.split("__")[0], item_name: i.name, price: i.price, quantity: i.qty })),
    });
  }, [loaded, items, total, market, refresh]);

  // The order this page already reported. The effect below re-runs when the
  // cart empties (clear) and while redirecting; without this guard each
  // re-run sent another Purchase to Meta.
  const reportedOrder = useRef<string | null>(null);

  useEffect(() => {
    if (state.ok) {
      if (reportedOrder.current === (state.orderNumber ?? "")) return;
      reportedOrder.current = state.orderNumber ?? "";

      // Only confirmed (cash on delivery) orders carry `purchase`; card orders
      // are reported by the server once Kashier confirms the payment.
      const p = state.purchase;
      let reported = Promise.resolve();
      if (p) {
        fbq.setUserData({
          em: p.email,
          ph: p.phone ? normalizePhoneForPixel(p.phone, market) : null,
        });
        fbq.event(
          "Purchase",
          {
            content_type: "product",
            content_ids: p.contentIds,
            contents: p.contents.map((c) => ({ id: c.id, quantity: c.quantity })),
            value: p.value,
            currency: p.currency,
            num_items: p.contents.reduce((n, c) => n + c.quantity, 0),
            order_id: state.orderNumber,
          },
          p.eventId,
        );
        reported = gtag.trackPurchase({
          orderNumber: state.orderNumber ?? "",
          value: p.value,
          currency: p.currency,
          // One entry per cart line, in cart order; the cart still holds the names here.
          items: p.contents.map((c, i) => ({
            item_id: c.id,
            item_name: items[i]?.name,
            price: c.item_price,
            quantity: c.quantity,
          })),
        });
      }

      clear();
      // Card orders continue to Kashier's hosted payment page.
      const next =
        state.paymentUrl ??
        `/${locale}/order-confirmation${
          state.orderNumber ? `?order=${state.orderNumber}` : ""
        }`;
      reported.then(() => {
        window.location.href = next;
      });
    } else if (state.error) {
      if (state.refreshCart) refresh();
      Swal.fire({
        title: dict.errorTitle,
        text: state.error || dict.errorText,
        icon: "error",
        confirmButtonColor: "#c85a32",
        confirmButtonText: locale === "ar" ? "حسناً" : "OK",
        customClass: { popup: "rounded-sharp" },
      });
    }
  }, [state, dict, clear, refresh, locale, items, total, market]);

  const handleVerifyCoupon = async () => {
    if (!couponCodeInput.trim()) return;
    setVerifying(true);
    setVerificationError(null);
    try {
      const res = await verifyCouponCode(couponCodeInput.trim());
      if (res.valid) {
        setVerifiedCoupon(res);
        setVerificationError(null);
        Swal.fire({
          toast: true,
          position: "top",
          icon: "success",
          title: dict.couponApplied || "Coupon applied successfully!",
          showConfirmButton: false,
          timer: 2000,
        });
      } else {
        setVerifiedCoupon(null);
        let errorMsg = dict.couponInvalid || "Coupon code is invalid or expired.";
        if (res.error === "expired") {
          errorMsg = locale === "ar" ? "كود الخصم منتهي الصلاحية." : "Coupon code is expired.";
        } else if (res.error === "max_usages_reached") {
          errorMsg = locale === "ar" ? "لقد تم استخدام هذا الكود بالحد الأقصى المسموح به." : "Coupon usage limit reached.";
        }
        setVerificationError(errorMsg);
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: errorMsg,
          showConfirmButton: false,
          timer: 3000,
        });
      }
    } catch {
      setVerifiedCoupon(null);
      setVerificationError(dict.couponInvalid || "Coupon code is invalid or expired.");
    } finally {
      setVerifying(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-brand-text/60 mb-6">{dict.emptyCart}</p>
        <Link
          href={`/${locale}/shop`}
          className="inline-flex items-center rounded-sharp bg-brand-primary px-6 py-3.5 font-semibold text-brand-bg hover:bg-brand-secondary transition-colors"
        >
          {locale === "ar" ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    );
  }

  // Calculations
  const subtotal = rawSubtotal || items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const afterB2G1 = Math.max(0, subtotal - (b2g1Discount || 0));
  let discount = 0;
  if (verifiedCoupon && verifiedCoupon.valid && verifiedCoupon.discount_value) {
    if (verifiedCoupon.discount_type === "percentage") {
      discount = (verifiedCoupon.discount_value / 100) * afterB2G1;
    } else if (verifiedCoupon.discount_type === "fixed") {
      discount = verifiedCoupon.discount_value;
    }
    if (discount > afterB2G1) discount = afterB2G1;
  }
  const afterDiscount = afterB2G1 - discount;
  const shipping = shippingFee(gov, afterB2G1, market);
  const finalTotal = afterDiscount + shipping;
  const govName =
    regions.find((g) => g.key === gov)?.[
      locale === "ar" ? "name_ar" : "name_en"
    ] ?? "";

  // Serialize items in the format the database orders table expects:
  // Array of { product_id, name_ar, name_en, price, quantity, size }
  const serializedItems = items.map((item) => ({
    product_id: item.id,
    name_ar: item.name,
    name_en: item.name,
    price: item.price,
    quantity: item.qty,
    size: "Free Size",
  }));

  return (
    <form action={formAction} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="items" value={JSON.stringify(serializedItems)} />
      <input type="hidden" name="total_price" value={finalTotal} />
      <input type="hidden" name="coupon_code" value={verifiedCoupon?.code || ""} />
      <input type="hidden" name="shipping_fee" value={shipping} />
      <input type="hidden" name="city" value={govName} />
      <input type="hidden" name="governorate_key" value={gov} />
      <input type="hidden" name="district_id" value={districtId} />

      {/* Shipping Details form */}
      <div className="min-w-0 lg:col-span-7 bg-white p-5 sm:p-8 border border-brand-secondary/15 rounded-sharp shadow-sm flex flex-col gap-6 text-sm">
        <h2 className="font-arabic text-xl font-bold text-brand-text border-b border-brand-secondary/15 pb-2 mb-2">
          {locale === "ar" ? "تفاصيل الشحن والتوصيل" : "Shipping Details"}
        </h2>

        <label className="flex flex-col gap-1.5">
          <span className="font-semibold text-brand-text">{dict.fullName} *</span>
          <input
            name="full_name"
            required
            defaultValue={initialUser?.fullName}
            placeholder={dict.fullName}
            className={field}
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-brand-text">{dict.phone} *</span>
            <input
              name="phone"
              type="tel"
              required
              defaultValue={initialUser?.phone}
              placeholder={dict.phone}
              className={field}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-brand-text">{dict.email}</span>
            <input
              name="email"
              type="email"
              defaultValue={initialUser?.email}
              placeholder="name@example.com"
              className={field}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-brand-text">{dict.city} *</span>
            <select
              required
              value={gov}
              onChange={(e) => setGov(e.target.value)}
              className={field}
            >
              <option value="">
                {market === "sa"
                  ? locale === "ar"
                    ? "اختر المنطقة"
                    : "Select region"
                  : (dict.selectGovernorate ??
                    (locale === "ar" ? "اختر المحافظة" : "Select governorate"))}
              </option>
              {regions.map((g) => (
                <option key={g.key} value={g.key}>
                  {locale === "ar" ? g.name_ar : g.name_en}
                </option>
              ))}
            </select>
          </label>
          {market === "eg" && gov && (districtsLoading || districts.length > 0) && (
            <label className="flex flex-col gap-1.5">
              <span className="font-semibold text-brand-text">
                {locale === "ar" ? "المنطقة / الحي" : "Area / District"} *
              </span>
              <select
                required={districts.length > 0}
                disabled={districtsLoading}
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className={field}
              >
                <option value="">
                  {districtsLoading
                    ? locale === "ar"
                      ? "جاري التحميل..."
                      : "Loading..."
                    : locale === "ar"
                      ? "اختر المنطقة"
                      : "Select area"}
                </option>
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {locale === "ar" ? d.name_ar : d.name_en}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold text-brand-text">{dict.address} *</span>
            <input
              name="address"
              required
              placeholder={dict.address}
              className={field}
            />
          </label>
        </div>

        {/* Payment Method section */}
        <div className="border-t border-brand-secondary/15 pt-6 mt-2">
          <h3 className="font-arabic text-md font-bold text-brand-text mb-3">
            {dict.paymentMethod || "Payment Method"}
          </h3>

          {!paymentsEnabled ? (
            /* COD-only (current live state — Kashier flag is off) */
            <div className="rounded-sharp border border-brand-primary bg-brand-primary/5 p-4 flex flex-col gap-1.5">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked
                  readOnly
                  className="accent-brand-primary h-4 w-4"
                />
                <span className="font-bold text-sm text-brand-text">
                  {dict.codOnly || "Cash on Delivery (COD)"}
                </span>
              </label>
              <p className="text-brand-text/60 text-xs ps-7">
                {dict.visaSoon || "Card and Visa payments will be available soon"}
              </p>
            </div>
          ) : (
            /* COD + card via Kashier (only when PAYMENTS_ENABLED + keys) */
            <div className="flex flex-col gap-3">
              <label
                className={`rounded-sharp border p-4 flex items-center gap-3 cursor-pointer transition-colors ${
                  payMethod === "cod"
                    ? "border-brand-primary bg-brand-primary/5"
                    : "border-brand-secondary/20 bg-white hover:border-brand-primary/40"
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  checked={payMethod === "cod"}
                  onChange={() => setPayMethod("cod")}
                  className="accent-brand-primary h-4 w-4"
                />
                <span className="font-bold text-sm text-brand-text">
                  {dict.codOnly || "Cash on Delivery (COD)"}
                </span>
              </label>
              <label
                className={`rounded-sharp border p-4 flex flex-col gap-1 cursor-pointer transition-colors ${
                  payMethod === "card"
                    ? "border-brand-primary bg-brand-primary/5"
                    : "border-brand-secondary/20 bg-white hover:border-brand-primary/40"
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment_method"
                    value="card"
                    checked={payMethod === "card"}
                    onChange={() => setPayMethod("card")}
                    className="accent-brand-primary h-4 w-4"
                  />
                  <span className="font-bold text-sm text-brand-text">
                    {dict.payCard || "Card / wallet (Kashier)"}
                  </span>
                </span>
                <span className="text-brand-text/60 text-xs ps-7">
                  {dict.payCardHint ||
                    "You'll be redirected to Kashier's secure payment page."}
                </span>
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Cart Summary side */}
      <div className="min-w-0 lg:col-span-5 bg-white p-5 sm:p-8 border border-brand-secondary/15 rounded-sharp shadow-sm flex flex-col gap-6 text-sm self-start">
        <h2 className="font-arabic text-xl font-bold text-brand-text border-b border-brand-secondary/15 pb-2 mb-2">
          {dict.orderSummary}
        </h2>

        <div className="flex flex-col divide-y divide-brand-secondary/10 max-h-[220px] overflow-y-auto pr-1">
          {items.map((item) => (
            <div key={item.id} className="flex gap-4 py-3 items-center">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/10">
                <SafeImage
              cldWidth={200} src={item.image} alt={item.name} fill sizes="56px" className="object-cover" />
              </div>
              <div className="flex-grow min-w-0">
                <h4 className="font-semibold text-xs text-brand-text truncate">{item.name}</h4>
                <p className="text-[11px] text-brand-text/50 font-mono mt-0.5">
                  {item.qty} x {item.price.toLocaleString()} {currency}
                </p>
              </div>
              <span className="font-bold font-mono text-xs text-brand-text">
                {(item.price * item.qty).toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        {/* Coupon Code Input */}
        <div className="border-t border-brand-secondary/10 pt-4 flex flex-col gap-2">
          <span className="font-semibold text-brand-text text-xs">
            {locale === "ar" ? "هل لديك كود خصم؟" : "Have a coupon code?"}
          </span>
          <div className="flex gap-2">
            <input
              type="text"
              value={couponCodeInput}
              onChange={(e) => setCouponCodeInput(e.target.value)}
              placeholder={dict.couponPlaceholder || "Enter coupon code"}
              disabled={verifying || !!verifiedCoupon}
              className="min-w-0 flex-grow rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-xs text-brand-text outline-none focus:border-brand-primary uppercase disabled:opacity-60"
            />
            {verifiedCoupon ? (
              <button
                type="button"
                onClick={() => {
                  setVerifiedCoupon(null);
                  setCouponCodeInput("");
                }}
                className="rounded-sharp border border-red-500 text-red-500 hover:bg-red-500 hover:text-white px-3 py-2 text-xs font-semibold transition-colors"
              >
                {locale === "ar" ? "إزالة" : "Remove"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleVerifyCoupon}
                disabled={verifying || !couponCodeInput.trim()}
                className="rounded-sharp bg-brand-secondary text-brand-bg hover:bg-brand-primary px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {verifying ? (locale === "ar" ? "جاري..." : "Checking...") : (dict.couponApply || "Apply")}
              </button>
            )}
          </div>
          {verificationError && (
            <p className="text-red-500 text-[11px] mt-1">{verificationError}</p>
          )}
          {verifiedCoupon && (
            <p className="text-green-600 text-[11px] mt-1 font-semibold">
              {dict.couponApplied}
            </p>
          )}
        </div>

        <div className="border-t border-brand-secondary/15 pt-4 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-brand-text/70">
            <span>{dict.subtotal ?? (locale === "ar" ? "الإجمالي الفرعي" : "Subtotal")}</span>
            <span className="font-mono">
              {subtotal.toLocaleString()} {currency}
            </span>
          </div>

          {b2g1Discount > 0 && (
            <div className="flex items-center justify-between text-xs text-emerald-600 font-semibold">
              <span>{locale === "ar" ? "خصم عرض (2+1 هدية)" : "B2G1 Offer Discount"}</span>
              <span className="font-mono">
                -{b2g1Discount.toLocaleString()} {currency}
              </span>
            </div>
          )}

          {discount > 0 && (
            <div className="flex items-center justify-between text-xs text-green-600 font-semibold">
              <span>{dict.discountLabel || "Discount"}</span>
              <span className="font-mono">
                -{discount.toLocaleString()} {currency}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-brand-text/70">
            <span>{dict.shipping ?? (locale === "ar" ? "الشحن" : "Shipping")}</span>
            <span className="font-mono">
              {!gov
                ? "—"
                : shipping === 0
                  ? (dict.freeShipping ?? (locale === "ar" ? "مجاني" : "Free"))
                  : `${shipping.toLocaleString()} ${currency}`}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-brand-secondary/10 pt-2 font-bold text-base">
            <span>{dict.total}</span>
            <span className="font-mono text-brand-primary text-lg">
              {finalTotal.toLocaleString()} {currency}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="rounded-sharp bg-brand-primary py-3.5 px-6 font-semibold text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60 text-base mt-2"
        >
          {pending ? dict.submitting : dict.submit}
        </button>
      </div>
    </form>
  );
}
