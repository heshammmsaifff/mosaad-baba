"use client";

import { useTransition, useState } from "react";
import Swal from "sweetalert2";
import { Eye, Phone, MapPin, Package, ShoppingBag, MessageCircle } from "lucide-react";
import { updateOrderStatus } from "@/lib/catalog-actions";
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
};

export function OrdersList({
  locale,
  orders,
  dict,
}: {
  locale: string;
  orders: Order[];
  dict: Dictionary["dashboard"];
}) {
  const [pending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>("all");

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

  const showOrderDetails = (order: Order) => {
    const itemsHtml = order.items
      .map(
        (item) => `
      <div class="flex items-center justify-between border-b border-brand-secondary/10 py-2.5 text-xs text-brand-text">
        <div class="flex flex-col text-start">
          <span class="font-bold">${locale === "ar" ? item.name_ar : item.name_en}</span>
          <span class="text-brand-text/50 mt-0.5">
            ${locale === "ar" ? "المقاس" : "Size"}: ${item.size} 
            ${item.color_name_ar ? ` | ${locale === "ar" ? "اللون" : "Color"}: ${locale === "ar" ? item.color_name_ar : item.color_name_en}` : ""}
          </span>
        </div>
        <div class="text-end">
          <span class="font-mono">${item.quantity} x ${item.price} ${locale === "ar" ? "ج.م" : "EGP"}</span>
        </div>
      </div>
    `,
      )
      .join("");

    Swal.fire({
      title: `<span class="text-lg font-bold">${locale === "ar" ? "تفاصيل الطلب" : "Order Details"}</span>`,
      html: `
        <div dir="${locale === "ar" ? "rtl" : "ltr"}" class="text-start flex flex-col gap-3 font-sans text-brand-text">
          <div class="bg-brand-secondary/5 p-3 rounded-sharp text-xs">
            <p><strong>${locale === "ar" ? "العميل" : "Customer"}:</strong> ${order.full_name}</p>
            <p class="mt-1"><strong>${locale === "ar" ? "الهاتف" : "Phone"}:</strong> <a href="tel:${order.phone}" class="underline">${order.phone}</a></p>
            <p class="mt-1"><strong>${locale === "ar" ? "المحافظة" : "City"}:</strong> ${order.city}</p>
            <p class="mt-1"><strong>${locale === "ar" ? "العنوان بالتفصيل" : "Address"}:</strong> ${order.shipping_address}</p>
          </div>
          <div class="mt-2">
            <h4 class="font-bold text-xs border-b border-brand-secondary/15 pb-1 mb-2">${locale === "ar" ? "المنتجات المطلوبة" : "Ordered Products"}</h4>
            ${itemsHtml}
          </div>
          <div class="flex justify-between font-bold text-sm mt-3 pt-3 border-t border-brand-secondary/15">
            <span>${locale === "ar" ? "الإجمالي" : "Total"}:</span>
            <span class="font-mono text-brand-primary">${order.total_price} ${locale === "ar" ? "ج.م" : "EGP"}</span>
          </div>
        </div>
      `,
      confirmButtonText: locale === "ar" ? "إغلاق" : "Close",
      confirmButtonColor: "#c85a32",
      customClass: { popup: "rounded-sharp" },
    });
  };

  // Prefilled WhatsApp message telling the customer their order's current status.
  const waStatusLink = (order: Order) => {
    const text =
      locale === "ar"
        ? `مرحبًا ${order.full_name} 👋\nطلبك رقم #${order.order_number} من مسعد بابا حالته الآن: ${translateStatus(order.status)}.\nشكرًا لتسوقك معنا!`
        : `Hi ${order.full_name} 👋\nYour Mosaad Baba order #${order.order_number} is now: ${translateStatus(order.status)}.\nThank you for shopping with us!`;
    return whatsappLinkTo(order.phone, text);
  };

  const filteredOrders =
    filterStatus === "all"
      ? orders
      : orders.filter((o) => o.status === filterStatus);

  const statuses: Order["status"][] = ["pending", "processing", "shipped", "completed", "cancelled"];

  return (
    <div className="flex flex-col gap-6 text-brand-text">
      {/* Filters toolbar */}
      <div className="flex flex-wrap gap-2 border-b border-brand-secondary/10 pb-4">
        <button
          onClick={() => setFilterStatus("all")}
          className={`px-4 py-2 text-xs font-semibold rounded-sharp transition-colors ${
            filterStatus === "all"
              ? "bg-brand-secondary text-brand-bg"
              : "bg-white text-brand-text border border-brand-secondary/20 hover:bg-brand-secondary/5"
          }`}
        >
          {locale === "ar" ? "الكل" : "All"} ({orders.length})
        </button>
        {statuses.map((status) => {
          const count = orders.filter((o) => o.status === status).length;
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

      {filteredOrders.length === 0 ? (
        <p className="text-brand-text/60 py-8">
          {locale === "ar" ? "لا توجد طلبات في هذه الحالة." : "No orders found in this status."}
        </p>
      ) : (
        <div className="overflow-x-auto shadow-sm border border-brand-secondary/15 rounded-sharp bg-white">
          <table className="w-full text-start bg-white text-sm" dir={locale === "ar" ? "rtl" : "ltr"}>
            <thead>
              <tr className="bg-brand-secondary/5 text-brand-text/70 uppercase tracking-widest border-b border-brand-secondary/15">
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
                    {order.total_price} {locale === "ar" ? "ج.م" : "EGP"}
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
