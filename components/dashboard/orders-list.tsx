"use client";

import { useCurrency, useMarket } from "@/components/market/market-provider";
import { useTransition, useState } from "react";
import Swal from "sweetalert2";
import {
  Eye,
  Phone,
  MapPin,
  MessageCircle,
  FileSpreadsheet,
  Truck,
  Printer,
  RefreshCw,
  CalendarDays,
  X,
} from "lucide-react";
import { updateOrderStatus } from "@/lib/catalog-actions";
import { removeOrderItem } from "@/lib/order-edit-actions";
import { createBostaShipment, printBostaWaybill, syncBostaShipment } from "@/lib/bosta-actions";
import { useRouter } from "next/navigation";
import { whatsappLinkTo } from "@/lib/site-config";
import type { Dictionary } from "@/i18n/dictionaries";

export type OrderItem = {
  product_id: string;
  name_ar: string;
  name_en: string;
  size: string;
  color_name_ar?: string;
  color_name_en?: string;
  quantity: number;
  price: number;
  free_qty?: number;
};

export type Order = {
  id: string;
  order_number: number;
  user_id: string | null;
  full_name: string;
  phone: string;
  email: string | null;
  city: string;
  shipping_address: string;
  items: OrderItem[];
  total_price: number;
  status: "pending" | "processing" | "shipped" | "completed" | "cancelled";
  created_at: string;
  coupon_code?: string | null;
  discount_amount?: number | null;
  b2g1_discount?: number | null;
  shipping_fee?: number | null;
  payment_method?: string | null;
  payment_status?: string | null;
  market?: string | null;
  district_name?: string | null;
  bosta_tracking?: string | null;
  bosta_state?: number | null;
  bosta_exception?: string | null;
};

/** Bosta state labels shown in the orders table (mirrors lib/bosta.ts). */
const BOSTA_LABELS: Record<number, [string, string]> = {
  10: ["تم طلب الاستلام", "Pickup requested"],
  11: ["في انتظار خط السير", "Waiting for route"],
  20: ["تم تعيين مندوب", "Route assigned"],
  21: ["اتاستلم من المتجر", "Picked up"],
  24: ["في مخزن بسطة", "At Bosta warehouse"],
  30: ["في الطريق بين الفروع", "In transit"],
  41: ["مع المندوب للعميل", "Out for delivery"],
  45: ["اتسلّم للعميل", "Delivered"],
  46: ["رجع للمتجر", "Returned"],
  47: ["مشكلة في التوصيل", "Delivery exception"],
  48: ["اتلغت", "Terminated"],
  49: ["اتلغت", "Canceled"],
  100: ["ضاعت", "Lost"],
  101: ["اتلفت", "Damaged"],
};

/** Customer-typed text goes into SweetAlert's HTML; never let it run as markup. */
const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Store timezone, so "today" in the filters matches the storefront's day. */
const STORE_TIMEZONE = "Africa/Cairo";

/** `yyyy-mm-dd` of an order in store time, for comparing against the date inputs. */
function storeDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const get = (type: string) => parts.find((x) => x.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function OrdersList({
  locale,
  orders,
  dict,
}: {
  locale: string;
  orders: Order[];
  dict: Dictionary["dashboard"];
}) {
  const market = useMarket();
  const currency = useCurrency(locale);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const f = (dict as any).ordersFilters ?? {};
  const isAr = locale === "ar";

  const translateStatus = (status: string) => {
    switch (status) {
      case "pending":
        return locale === "ar" ? "قيد الانتظار" : "Pending";
      case "processing":
        return locale === "ar" ? "تحت المعالجة" : "Processing";
      case "shipped":
        return locale === "ar" ? "تم الشحن" : "Shipped";
      case "completed":
        return locale === "ar" ? "مكتمل" : "Completed";
      case "cancelled":
        return locale === "ar" ? "ملغي" : "Cancelled";
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "processing":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "shipped":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const confirmed = await Swal.fire({
      title: locale === "ar" ? "تعديل حالة الطلب؟" : "Update order status?",
      text: `${locale === "ar" ? "هل تريد تغيير حالة الطلب إلى" : "Change status to"} "${translateStatus(newStatus)}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: locale === "ar" ? "تأكيد" : "Confirm",
      cancelButtonText: locale === "ar" ? "إلغاء" : "Cancel",
      confirmButtonColor: "#c85a32",
    });

    if (!confirmed.isConfirmed) return;

    const fd = new FormData();
    fd.set("id", orderId);
    fd.set("status", newStatus);
    fd.set("locale", locale);

    startTransition(async () => {
      const res = await updateOrderStatus(fd);
      if (res.ok) {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "success",
          title: dict.saved,
          showConfirmButton: false,
          timer: 1800,
        });
      } else {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: res.error || "Error updating status",
          showConfirmButton: false,
          timer: 3000,
        });
      }
    });
  };

  const [bostaBusy, setBostaBusy] = useState<string | null>(null);

  const shipWithBosta = async (order: Order) => {
    const ok = await Swal.fire({
      icon: "question",
      title: isAr ? "تشحن الطلب مع بسطة؟" : "Ship this order with Bosta?",
      html: isAr
        ? `هتتعمل شحنة على بسطة لطلب <b>#${esc(order.order_number)}</b> بمبلغ تحصيل <b>${esc(order.total_price)} ${esc(currency)}</b>، والطلب هيتحول لـ «تحت المعالجة».`
        : `A Bosta shipment will be created for order <b>#${esc(order.order_number)}</b> collecting <b>${esc(order.total_price)} ${esc(currency)}</b>; the order moves to Processing.`,
      showCancelButton: true,
      confirmButtonText: isAr ? "اشحن" : "Ship",
      cancelButtonText: isAr ? "إلغاء" : "Cancel",
      confirmButtonColor: "#c85a32",
      customClass: { popup: "rounded-sharp" },
    });
    if (!ok.isConfirmed) return;
    setBostaBusy(order.id);
    const res = await createBostaShipment(order.id, locale);
    setBostaBusy(null);
    if (!res.ok) {
      Swal.fire({ icon: "error", title: res.error, confirmButtonColor: "#c85a32", customClass: { popup: "rounded-sharp" } });
      return;
    }
    router.refresh();
    Swal.fire({
      toast: true,
      position: "top",
      icon: "success",
      title: isAr ? `اتعملت الشحنة — رقم التتبع ${res.tracking}` : `Shipment created — tracking ${res.tracking}`,
      showConfirmButton: false,
      timer: 3500,
    });
  };

  const printWaybill = async (order: Order) => {
    setBostaBusy(order.id);
    const res = await printBostaWaybill(order.id, locale);
    setBostaBusy(null);
    if (!res.ok || !res.pdf) {
      Swal.fire({ icon: "error", title: res.ok ? "Empty PDF" : res.error, confirmButtonColor: "#c85a32", customClass: { popup: "rounded-sharp" } });
      return;
    }
    const bytes = Uint8Array.from(atob(res.pdf), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  /** Shipment ended without delivery (cancelled, deleted, returned, lost...). */
  const bostaEnded = (order: Order) =>
    order.bosta_state != null && [46, 48, 49, 100, 101].includes(order.bosta_state);

  const canShipWithBosta = (order: Order) =>
    (order.market ?? "eg") === "eg" &&
    (!order.bosta_tracking || bostaEnded(order)) &&
    (order.status === "pending" || order.status === "processing");

  const syncWithBosta = async (order: Order) => {
    setBostaBusy(order.id);
    const res = await syncBostaShipment(order.id, locale);
    setBostaBusy(null);
    if (!res.ok) {
      Swal.fire({ icon: "error", title: res.error, confirmButtonColor: "#c85a32", customClass: { popup: "rounded-sharp" } });
      return;
    }
    router.refresh();
    const label = res.state != null ? BOSTA_LABELS[res.state] : undefined;
    Swal.fire({
      toast: true,
      position: "top",
      icon: "success",
      title: `${isAr ? "حالة بسطة" : "Bosta state"}: ${label ? label[isAr ? 0 : 1] : res.state}`,
      showConfirmButton: false,
      timer: 3000,
    });
  };

  const canEdit = (order: Order) =>
    !order.bosta_tracking &&
    (order.status === "pending" || order.status === "processing") &&
    !(order.payment_method === "card" && order.payment_status === "paid");

  /** Ask how many units to drop, confirm, save, then show the updated order. */
  const removeItem = async (order: Order, index: number) => {
    const item = order.items[index];
    if (!item) return;
    const name = isAr ? item.name_ar : item.name_en;
    let qty = 1;

    if (item.quantity > 1) {
      const res = await Swal.fire({
        title: isAr ? "تشيل كام قطعة؟" : "Remove how many?",
        text: name,
        input: "number",
        inputValue: item.quantity,
        inputAttributes: { min: "1", max: String(item.quantity), step: "1" },
        showCancelButton: true,
        confirmButtonText: isAr ? "التالي" : "Next",
        cancelButtonText: isAr ? "رجوع" : "Back",
        confirmButtonColor: "#c85a32",
        customClass: { popup: "rounded-sharp" },
        inputValidator: (v) => {
          const n = Number(v);
          if (!Number.isInteger(n) || n < 1 || n > item.quantity) {
            return isAr ? `اكتب رقم من 1 لـ ${item.quantity}` : `Enter 1 to ${item.quantity}`;
          }
          return null;
        },
      });
      if (!res.isConfirmed) return showOrderDetails(order);
      qty = Number(res.value);
    }

    const confirm = await Swal.fire({
      icon: "warning",
      title: isAr ? "تشيل المنتج من الطلب؟" : "Remove from order?",
      html: isAr
        ? `هيتشال <b>${qty}</b> من «${esc(name)}»، والإجمالي هيتحسب من جديد، والكمية هترجع للمخزون.`
        : `<b>${qty}</b> × “${esc(name)}” will be removed, the total recalculated, and the stock returned.`,
      showCancelButton: true,
      confirmButtonText: isAr ? "شيله" : "Remove",
      cancelButtonText: isAr ? "رجوع" : "Back",
      confirmButtonColor: "#dc2626",
      customClass: { popup: "rounded-sharp" },
    });
    if (!confirm.isConfirmed) return showOrderDetails(order);

    Swal.showLoading();
    const res = await removeOrderItem({ orderId: order.id, index, qty, locale });
    if (!res.ok) {
      await Swal.fire({
        icon: "error",
        title: res.error,
        confirmButtonColor: "#c85a32",
        customClass: { popup: "rounded-sharp" },
      });
      return showOrderDetails(order);
    }
    router.refresh();
    showOrderDetails({
      ...order,
      items: res.items as unknown as OrderItem[],
      total_price: res.total_price,
      b2g1_discount: res.b2g1_discount,
      discount_amount: res.discount_amount,
    });
  };

  const showOrderDetails = (order: Order) => {
    const editable = canEdit(order) && order.items.length > 0;
    const itemsHtml = order.items
      .map(
        (item, i) => `
      <div class="flex items-center justify-between gap-3 border-b border-brand-secondary/10 py-2.5 text-xs text-brand-text">
        <div class="flex flex-col text-start">
          <span class="font-bold">${esc(isAr ? item.name_ar : item.name_en)}</span>
          <span class="text-brand-text/50 mt-0.5">
            ${isAr ? "المقاس" : "Size"}: ${esc(item.size)}
            ${item.color_name_ar ? ` | ${isAr ? "اللون" : "Color"}: ${esc(isAr ? item.color_name_ar : item.color_name_en)}` : ""}
          </span>
        </div>
        <div class="flex items-center gap-3">
          <div class="text-end">
            <span class="font-mono">${esc(item.quantity)} x ${esc(item.price)} ${esc(currency)}</span>
            ${item.free_qty ? `<span class="block text-emerald-700 font-semibold">${isAr ? `${esc(item.free_qty)} هدية` : `${esc(item.free_qty)} free`}</span>` : ""}
          </div>
          ${
            editable && order.items.length > 1
              ? `<button type="button" data-remove="${i}" title="${isAr ? "شيل من الطلب" : "Remove from order"}" class="shrink-0 rounded-sharp border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50">${isAr ? "حذف" : "Remove"}</button>`
              : ""
          }
        </div>
      </div>
    `,
      )
      .join("");

    const editNote = !canEdit(order)
      ? `<p class="mt-2 text-[11px] text-brand-text/50">${isAr ? "مينفعش تعدّل المنتجات في طلب اتعمله شحنة بسطة أو اتشحن أو اكتمل أو اتلغى أو مدفوع بالبطاقة." : "Items can't be edited once a Bosta shipment exists, or the order is shipped, completed, cancelled or paid by card."}</p>`
      : order.items.length === 1
        ? `<p class="mt-2 text-[11px] text-brand-text/50">${isAr ? "ده آخر منتج في الطلب؛ لإزالته غيّر الحالة لـ «ملغي»." : "This is the last item; cancel the order to remove it."}</p>`
        : "";

    Swal.fire({
      title: `<span class="text-lg font-bold">${isAr ? "تفاصيل الطلب" : "Order Details"} #${esc(order.order_number)}</span>`,
      html: `
        <div dir="${isAr ? "rtl" : "ltr"}" class="text-start flex flex-col gap-3 font-sans text-brand-text">
          <div class="bg-brand-secondary/5 p-3 rounded-sharp text-xs">
            <p><strong>${isAr ? "العميل" : "Customer"}:</strong> ${esc(order.full_name)}</p>
            <p class="mt-1"><strong>${isAr ? "الهاتف" : "Phone"}:</strong> <a href="tel:${esc(order.phone)}" class="underline">${esc(order.phone)}</a></p>
            <p class="mt-1"><strong>${isAr ? "المحافظة" : "City"}:</strong> ${esc(order.city)}${order.district_name ? ` — ${esc(order.district_name)}` : ""}</p>
            <p class="mt-1"><strong>${isAr ? "العنوان بالتفصيل" : "Address"}:</strong> ${esc(order.shipping_address)}</p>
          </div>
          <div class="mt-2">
            <h4 class="font-bold text-xs border-b border-brand-secondary/15 pb-1 mb-2">${isAr ? "المنتجات المطلوبة" : "Ordered Products"}</h4>
            ${itemsHtml}
            ${editNote}
          </div>
          ${Number(order.b2g1_discount) > 0 ? `<div class="flex justify-between text-xs mt-3 text-emerald-700 font-semibold"><span>${isAr ? "خصم عرض 2+1" : "Buy 2 Get 1 offer"}:</span><span class="font-mono">-${esc(order.b2g1_discount)}</span></div>` : ""}
          ${Number(order.discount_amount) > 0 ? `<div class="flex justify-between text-xs mt-1"><span>${isAr ? "خصم الكوبون" : "Coupon"}:</span><span class="font-mono">-${esc(order.discount_amount)}</span></div>` : ""}
          ${Number(order.shipping_fee) > 0 ? `<div class="flex justify-between text-xs mt-1"><span>${isAr ? "الشحن" : "Shipping"}:</span><span class="font-mono">${esc(order.shipping_fee)}</span></div>` : ""}
          <div class="flex justify-between font-bold text-sm mt-3 pt-3 border-t border-brand-secondary/15">
            <span>${isAr ? "الإجمالي" : "Total"}:</span>
            <span class="font-mono text-brand-primary">${esc(order.total_price)} ${esc(currency)}</span>
          </div>
        </div>
      `,
      confirmButtonText: isAr ? "إغلاق" : "Close",
      confirmButtonColor: "#c85a32",
      customClass: { popup: "rounded-sharp" },
      didOpen: (popup) => {
        popup.querySelectorAll<HTMLButtonElement>("[data-remove]").forEach((btn) => {
          btn.addEventListener("click", () => removeItem(order, Number(btn.dataset.remove)));
        });
      },
    });
  };

  // Prefilled WhatsApp message telling the customer their order's current status.
  const waStatusLink = (order: Order) => {
    const text =
      locale === "ar"
        ? `مرحبًا ${order.full_name} \nطلبك رقم #${order.order_number} من مسعد بابا حالته الآن: ${translateStatus(order.status)}.\nشكرًا لتسوقك معنا!`
        : `Hi ${order.full_name} \nYour Mosaad Baba order #${order.order_number} is now: ${translateStatus(order.status)}.\nThank you for shopping with us!`;
    return whatsappLinkTo(order.phone, text);
  };

  // Same predicate the export endpoint applies server-side, so the downloaded
  // file always matches what the table shows.
  const matchesFilters = (order: Order) => {
    if (filterStatus !== "all" && order.status !== filterStatus) return false;
    const day = storeDay(order.created_at);
    if (fromDate && day < fromDate) return false;
    if (toDate && day > toDate) return false;
    return true;
  };

  const dateFiltered = orders.filter(
    (o) =>
      (!fromDate || storeDay(o.created_at) >= fromDate) &&
      (!toDate || storeDay(o.created_at) <= toDate),
  );
  const filteredOrders = orders.filter(matchesFilters);
  const hasFilters = filterStatus !== "all" || fromDate !== "" || toDate !== "";

  const clearFilters = () => {
    setFilterStatus("all");
    setFromDate("");
    setToDate("");
  };

  const exportHref = (() => {
    const params = new URLSearchParams({ locale, market });
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    if (filterStatus !== "all") params.set("status", filterStatus);
    return `/api/dashboard/orders/export?${params.toString()}`;
  })();

  const statuses: Order["status"][] = ["pending", "processing", "shipped", "completed", "cancelled"];

  return (
    <div className="flex flex-col gap-6 text-brand-text">
      {/* Filters toolbar */}
      <div className="flex flex-col gap-4 border-b border-brand-secondary/10 pb-4">
        {/* Status filters — counts reflect the selected date range */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilterStatus("all")}
            className={`px-4 py-2 text-xs font-semibold rounded-sharp transition-colors ${
              filterStatus === "all"
                ? "bg-brand-secondary text-brand-bg"
                : "bg-white text-brand-text border border-brand-secondary/20 hover:bg-brand-secondary/5"
            }`}
          >
            {isAr ? "الكل" : "All"} ({dateFiltered.length})
          </button>
          {statuses.map((status) => {
            const count = dateFiltered.filter((o) => o.status === status).length;
            return (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 text-xs font-semibold rounded-sharp transition-colors ${
                  filterStatus === status
                    ? "bg-brand-secondary text-brand-bg"
                    : "bg-white text-brand-text border border-brand-secondary/20 hover:bg-brand-secondary/5"
                }`}
              >
                {translateStatus(status)} ({count})
              </button>
            );
          })}
        </div>

        {/* Date range + Excel export */}
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold text-brand-text/70">
              <CalendarDays size={12} className="text-brand-primary" />
              {f.dateFrom ?? (isAr ? "من تاريخ" : "From date")}
            </span>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              className="rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-xs text-brand-text outline-none focus:border-brand-primary"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold text-brand-text/70">
              <CalendarDays size={12} className="text-brand-primary" />
              {f.dateTo ?? (isAr ? "إلى تاريخ" : "To date")}
            </span>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              className="rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-xs text-brand-text outline-none focus:border-brand-primary"
            />
          </label>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 rounded-sharp border border-brand-secondary/25 px-3 py-2 text-xs font-medium text-brand-text/70 transition-colors hover:bg-brand-secondary/5"
            >
              <X size={13} />
              {f.clearFilters ?? (isAr ? "مسح الفلاتر" : "Clear filters")}
            </button>
          )}

          <div className="flex flex-col gap-1 ms-auto">
            <a
              href={exportHref}
              className="flex items-center gap-2 rounded-sharp bg-green-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-green-700"
            >
              <FileSpreadsheet size={15} />
              {f.exportExcel ?? (isAr ? "تصدير Excel" : "Export to Excel")}
              <span className="font-mono opacity-80">({filteredOrders.length})</span>
            </a>
            <span className="text-[10px] text-brand-text/50">
              {f.exportHint ??
                (isAr
                  ? "يصدّر الملف الطلبات حسب الفلاتر المختارة فقط."
                  : "The file contains only the orders matching the selected filters.")}
            </span>
          </div>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <p className="text-brand-text/60 py-8">
          {f.noMatchingOrders ??
            (isAr
              ? "لا توجد طلبات مطابقة للفلاتر المختارة."
              : "No orders match the selected filters.")}
        </p>
      ) : (
        <div className="overflow-x-auto shadow-sm border border-brand-secondary/15 rounded-sharp bg-white">
          <table className="w-full text-start bg-white text-sm" dir={locale === "ar" ? "rtl" : "ltr"}>
            <thead>
              <tr className="bg-brand-secondary/5 text-brand-text/70 uppercase tracking-widest border-b border-brand-secondary/15">
                <th className="px-6 py-4 font-bold text-start">
                  {isAr ? "الطلب" : "Order"}
                </th>
                <th className="px-6 py-4 font-bold text-start">العميل</th>
                <th className="px-6 py-4 font-bold text-start">المحافظة والعنوان</th>
                <th className="px-6 py-4 font-bold text-start">قيمة الطلب</th>
                <th className="px-6 py-4 font-bold text-start">الحالة</th>
                <th className="px-6 py-4 font-bold text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-secondary/10">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-brand-secondary/5 transition-colors">
                  <td className="px-6 py-4 text-brand-text/80">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono text-xs font-bold">#{order.order_number}</span>
                      <span className="text-[11px] text-brand-text/50" dir="ltr">
                        {storeDay(order.created_at)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-brand-text">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-bold">{order.full_name}</span>
                      <span className="flex items-center gap-1 text-xs text-brand-text/60">
                        <Phone size={10} className="text-brand-primary" />
                        <a href={`tel:${order.phone}`} className="hover:underline font-mono">{order.phone}</a>
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-brand-text/80">
                    <div className="flex flex-col gap-0.5 max-w-[200px] truncate">
                      <span className="font-semibold text-xs flex items-center gap-1">
                        <MapPin size={11} className="text-brand-secondary" />
                        {order.city}
                      </span>
                      <span className="text-xs text-brand-text/50 truncate">{order.shipping_address}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-brand-primary font-mono">
                    {order.total_price} {currency}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={order.status}
                      disabled={pending}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      className={`text-xs px-2.5 py-1.5 font-semibold rounded-sharp border ${getStatusColor(
                        order.status,
                      )} focus:outline-none cursor-pointer disabled:opacity-60`}
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {translateStatus(status)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => showOrderDetails(order)}
                        className="text-brand-secondary hover:text-brand-primary transition-colors p-1"
                        title="View Details"
                      >
                        <Eye size={18} />
                      </button>
                      {canShipWithBosta(order) && (
                        <button
                          type="button"
                          onClick={() => shipWithBosta(order)}
                          disabled={bostaBusy === order.id}
                          className="inline-flex items-center gap-1 rounded-sharp border border-brand-primary/30 px-2 py-1 text-[11px] font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-brand-bg disabled:opacity-50"
                          title={isAr ? "إنشاء شحنة على بسطة" : "Create Bosta shipment"}
                        >
                          <Truck size={14} />
                          {isAr ? "اشحن مع بسطة" : "Ship with Bosta"}
                        </button>
                      )}
                      {order.bosta_tracking && (
                        <div className="flex flex-col items-start gap-0.5 text-[11px] leading-tight">
                          <a
                            href={`https://bosta.co/tracking-shipments?shipment-number=${encodeURIComponent(order.bosta_tracking)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono font-semibold text-brand-secondary underline"
                            title={isAr ? "تتبع على بسطة" : "Track on Bosta"}
                          >
                            {order.bosta_tracking}
                          </a>
                          {order.bosta_state != null && (
                            <span className={order.bosta_state === 47 ? "text-red-600" : "text-brand-text/60"}>
                              {(BOSTA_LABELS[order.bosta_state] ?? [String(order.bosta_state), String(order.bosta_state)])[isAr ? 0 : 1]}
                            </span>
                          )}
                          {order.bosta_exception && (
                            <span className="max-w-[160px] truncate text-red-600" title={order.bosta_exception}>
                              {order.bosta_exception}
                            </span>
                          )}
                        </div>
                      )}
                      {order.bosta_tracking && (
                        <button
                          type="button"
                          onClick={() => syncWithBosta(order)}
                          disabled={bostaBusy === order.id}
                          className="text-brand-secondary hover:text-brand-primary transition-colors p-1 disabled:opacity-50"
                          title={isAr ? "تحديث الحالة من بسطة" : "Refresh status from Bosta"}
                        >
                          <RefreshCw size={16} className={bostaBusy === order.id ? "animate-spin" : ""} />
                        </button>
                      )}
                      {order.bosta_tracking && !bostaEnded(order) && (
                        <button
                          type="button"
                          onClick={() => printWaybill(order)}
                          disabled={bostaBusy === order.id}
                          className="text-brand-secondary hover:text-brand-primary transition-colors p-1 disabled:opacity-50"
                          title={isAr ? "طباعة البوليصة" : "Print waybill"}
                        >
                          <Printer size={18} />
                        </button>
                      )}
                      <a
                        href={waStatusLink(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-green-600 hover:text-green-700 transition-colors p-1"
                        title={locale === "ar" ? "إبلاغ العميل على واتساب" : "Notify customer on WhatsApp"}
                      >
                        <MessageCircle size={18} />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
