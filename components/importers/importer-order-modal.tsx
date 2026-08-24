"use client";

import { useState, useActionState, useEffect } from "react";
import { ShoppingBag, Send, X, Package, User, Phone, Mail, CheckCircle2 } from "lucide-react";
import Swal from "sweetalert2";
import { submitImporterOrder, type FormState } from "@/lib/importer-actions";
import { SaveButton } from "@/components/dashboard/save-button";
import type { Importer } from "@/lib/importer-types";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3.5 py-2.5 text-sm text-brand-text outline-none focus:border-brand-primary";

export function ImporterOrderModal({
  locale,
  importer,
  onClose,
}: {
  locale: string;
  importer: Importer;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    submitImporterOrder,
    {},
  );
  const isAr = locale === "ar";

  useEffect(() => {
    if (state.ok) {
      Swal.fire({
        icon: "success",
        title: isAr ? "تم إرسال طلب التوريد بنجاح!" : "Order Request Sent Successfully!",
        text: isAr
          ? "تم استلام طلبك وسيتم مراجعته والتواصل معك من قِبل إدارة مسعد بابا في أقرب وقت."
          : "Your request has been received. Our team will review it and contact you shortly.",
        confirmButtonText: isAr ? "حسناً" : "OK",
        confirmButtonColor: "#C85A32",
        customClass: { popup: "rounded-sharp" },
      });
      onClose();
    } else if (state.error) {
      Swal.fire({
        toast: true,
        position: "top",
        icon: "error",
        title: state.error,
        showConfirmButton: false,
        timer: 4000,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-sharp border border-brand-secondary/20 bg-white p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 end-4 flex h-8 w-8 items-center justify-center rounded-full bg-brand-secondary/10 text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
        >
          <X size={18} />
        </button>

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-brand-primary mb-2">
            <ShoppingBag size={22} />
            <span className="text-xs font-bold uppercase tracking-wider">
              {isAr ? "طلب بضاعة وتوريد" : "Commercial Supply Request"}
            </span>
          </div>
          <h2 className="font-arabic text-2xl font-bold text-brand-text">
            {isAr ? "تقديم طلب توريد بضائع" : "Submit Supply Order"}
          </h2>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-sharp bg-brand-secondary/10 px-2.5 py-1 text-xs text-brand-secondary font-semibold">
            <span>{isAr ? "المستورد المطلوب:" : "Target Importer:"}</span>
            <span className="text-brand-primary font-bold">
              {isAr ? importer.name_ar : (importer.name_en || importer.name_ar)}
            </span>
          </div>
        </div>

        {/* Form */}
        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="importer_id" value={importer.id} />
          <input
            type="hidden"
            name="importer_name"
            value={isAr ? importer.name_ar : (importer.name_en || importer.name_ar)}
          />

          {/* Trader Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-brand-text flex items-center gap-1.5">
              <User size={13} className="text-brand-secondary" />
              <span>{isAr ? "اسم التاجر / المحل أو الشركة" : "Trader / Business Name"}</span>
              <span className="text-red-500">*</span>
            </label>
            <input
              name="trader_name"
              required
              placeholder={isAr ? "مثال: مؤسسة الأمل للتجارة" : "e.g. Al Amal Trading Co."}
              className={field}
            />
          </div>

          {/* Phone & WhatsApp */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-brand-text flex items-center gap-1.5">
                <Phone size={13} className="text-brand-secondary" />
                <span>{isAr ? "رقم الهاتف للاتصال" : "Phone Number"}</span>
                <span className="text-red-500">*</span>
              </label>
              <input
                name="trader_phone"
                type="tel"
                required
                dir="ltr"
                placeholder="01000000000"
                className={field}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-brand-text flex items-center gap-1.5">
                <Phone size={13} className="text-[#25D366]" />
                <span>{isAr ? "رقم الواتساب" : "WhatsApp"}</span>
              </label>
              <input
                name="trader_whatsapp"
                type="tel"
                dir="ltr"
                placeholder="01000000000"
                className={field}
              />
            </div>
          </div>

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-brand-text flex items-center gap-1.5">
              <Mail size={13} className="text-brand-secondary" />
              <span>{isAr ? "البريد الإلكتروني (اختياري)" : "Email (Optional)"}</span>
            </label>
            <input
              name="trader_email"
              type="email"
              dir="ltr"
              placeholder="trader@example.com"
              className={field}
            />
          </div>

          {/* Items requested */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-brand-text flex items-center gap-1.5">
              <Package size={13} className="text-brand-primary" />
              <span>{isAr ? "تفاصيل البضائع / المنتجات المطلوبة" : "Requested Products & Items"}</span>
              <span className="text-red-500">*</span>
            </label>
            <textarea
              name="items_description"
              required
              rows={3}
              placeholder={
                isAr
                  ? "اكتب أسماء الأصناف، الموديلات، الماركات، أو المنتجات التي ترغب في طلبها من هذا المستورد بالتفصيل..."
                  : "Specify the exact products, models, brands, or categories you want to order..."
              }
              className={field}
            />
          </div>

          {/* Quantities & Specifications */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-brand-text">
              {isAr ? "الكميات التقريبية والمواصفات أو الملاحظات" : "Estimated Quantities & Notes"}
            </label>
            <textarea
              name="quantity_notes"
              rows={2}
              placeholder={
                isAr
                  ? "مثال: كرتونة من كل صنف / 50 قطعة / مطلوب ألوان محددة..."
                  : "e.g. 50 cartons / 100 units / specific colors..."
              }
              className={field}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={pending}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-sharp bg-brand-primary py-3 px-5 text-sm font-bold text-brand-bg transition-colors hover:bg-brand-primary/90 disabled:opacity-50 shadow-sm"
            >
              <Send size={16} />
              <span>
                {pending
                  ? isAr ? "جاري إرسال الطلب..." : "Sending..."
                  : isAr ? "إرسال طلب التوريد" : "Submit Order"}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-sharp border border-brand-secondary/30 px-5 py-3 text-sm font-medium text-brand-secondary transition-colors hover:bg-brand-secondary/10"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
