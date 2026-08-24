"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Phone,
  MessageCircle,
  Mail,
  Building2,
  Calendar,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
} from "lucide-react";
import Swal from "sweetalert2";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { updateImporterOrderStatus, deleteImporterOrder } from "@/lib/importer-actions";
import type { ImporterOrder, ImporterOrderStatus } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

export function ImporterOrdersList({
  locale,
  orders,
  dict,
}: {
  locale: string;
  orders: ImporterOrder[];
  dict: Dictionary["dashboard"];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const isAr = locale === "ar";

  const deleteDialogDict = {
    title: isAr ? "حذف طلب التوريد" : "Delete Order Request",
    productText: "",
    categoryText: "",
    couponText: isAr
      ? "هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع عن هذا الإجراء."
      : "Are you sure you want to delete this order request? This action cannot be undone.",
    confirm: isAr ? "نعم، احذف" : "Yes, delete",
    cancel: isAr ? "إلغاء" : "Cancel",
    deleted: isAr ? "تم حذف الطلب بنجاح" : "Order request deleted successfully",
    categoryHasProducts: "",
    error: isAr ? "فشل حذف الطلب" : "Failed to delete order",
  };

  const getStatusInfo = (status: ImporterOrderStatus) => {
    switch (status) {
      case "new":
        return {
          label: isAr ? "طلب جديد" : "New",
          color: "bg-blue-100 text-blue-700 border-blue-200",
          icon: AlertCircle,
        };
      case "in_progress":
        return {
          label: isAr ? "قيد المراجعة" : "In Progress",
          color: "bg-amber-100 text-amber-800 border-amber-200",
          icon: Clock,
        };
      case "contacted":
        return {
          label: isAr ? "تم التواصل مع التاجر" : "Contacted",
          color: "bg-purple-100 text-purple-700 border-purple-200",
          icon: MessageCircle,
        };
      case "completed":
        return {
          label: isAr ? "تم التنفيذ / مكتمل" : "Completed",
          color: "bg-green-100 text-green-700 border-green-200",
          icon: CheckCircle2,
        };
      case "cancelled":
        return {
          label: isAr ? "ملغي" : "Cancelled",
          color: "bg-red-100 text-red-700 border-red-200",
          icon: XCircle,
        };
      default:
        return {
          label: status,
          color: "bg-gray-100 text-gray-700 border-gray-200",
          icon: AlertCircle,
        };
    }
  };

  const handleStatusChange = (orderId: string, newStatus: ImporterOrderStatus) => {
    startTransition(async () => {
      const res = await updateImporterOrderStatus(orderId, newStatus, undefined, locale);
      if (res.ok) {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "success",
          title: isAr ? "تم تحديث حالة الطلب" : "Status updated",
          showConfirmButton: false,
          timer: 1500,
        });
        router.refresh();
      } else {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: res.error || (isAr ? "فشل التحديث" : "Update failed"),
          showConfirmButton: false,
          timer: 3000,
        });
      }
    });
  };

  const showOrderDetails = (order: ImporterOrder) => {
    const statusInfo = getStatusInfo(order.status);
    Swal.fire({
      title: `<span class="text-xl font-bold">${isAr ? "تفاصيل طلب التوريد" : "Supply Order Details"}</span>`,
      html: `
        <div dir="${isAr ? "rtl" : "ltr"}" class="text-start flex flex-col gap-3.5 font-sans text-brand-text text-sm">
          <div class="flex items-center justify-between border-b border-brand-secondary/15 pb-2">
            <span><strong>${isAr ? "المستورد المستهدف:" : "Target Importer:"}</strong> ${order.importer_name}</span>
            <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${statusInfo.color}">${statusInfo.label}</span>
          </div>
          <div><strong>${isAr ? "اسم التاجر / المحل:" : "Trader Name:"}</strong> ${order.trader_name}</div>
          <div class="flex items-center gap-4">
            <div><strong>${isAr ? "الهاتف:" : "Phone:"}</strong> <a href="tel:${order.trader_phone}" class="text-brand-primary underline font-mono">${order.trader_phone}</a></div>
            ${order.trader_whatsapp ? `<div><strong>${isAr ? "الواتساب:" : "WhatsApp:"}</strong> <a href="https://wa.me/${order.trader_whatsapp.replace(/\D/g, "")}" target="_blank" class="text-green-600 underline font-mono">${order.trader_whatsapp}</a></div>` : ""}
          </div>
          ${order.trader_email ? `<div><strong>${isAr ? "البريد الإلكتروني:" : "Email:"}</strong> ${order.trader_email}</div>` : ""}
          <div class="border-t border-brand-secondary/10 pt-2">
            <strong>${isAr ? "المنتجات والبضائع المطلوبة:" : "Requested Goods & Items:"}</strong>
            <div class="mt-1 p-3 bg-brand-bg rounded border border-brand-secondary/10 whitespace-pre-wrap leading-relaxed">${order.items_description}</div>
          </div>
          ${order.quantity_notes ? `
            <div>
              <strong>${isAr ? "الكميات والملاحظات:" : "Quantities & Notes:"}</strong>
              <div class="mt-1 p-2.5 bg-brand-bg rounded border border-brand-secondary/10 whitespace-pre-wrap">${order.quantity_notes}</div>
            </div>
          ` : ""}
          <div class="text-xs text-brand-text/50 pt-2 border-t border-brand-secondary/10">
            ${isAr ? "تاريخ الطلب:" : "Order Date:"} ${new Date(order.created_at).toLocaleString(isAr ? "ar-EG" : "en-US")}
          </div>
        </div>
      `,
      confirmButtonText: isAr ? "إغلاق" : "Close",
      confirmButtonColor: "#C85A32",
      customClass: { popup: "rounded-sharp" },
    });
  };

  const filtered = orders.filter((ord) => {
    const q = query.toLowerCase().trim();
    const matchesQuery =
      !q ||
      ord.trader_name?.toLowerCase().includes(q) ||
      ord.trader_phone?.includes(q) ||
      ord.importer_name?.toLowerCase().includes(q) ||
      ord.items_description?.toLowerCase().includes(q);

    if (!matchesQuery) return false;
    if (statusFilter !== "all" && ord.status !== statusFilter) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Controls & Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            size={18}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-brand-text/40"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? "ابحث باسم التاجر، رقم الهاتف، أو اسم المستورد..."
                : "Search by trader, phone, or importer..."
            }
            className="w-full rounded-sharp border border-brand-secondary/20 bg-white ps-10 pe-4 py-2.5 text-sm text-brand-text outline-none focus:border-brand-primary"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: isAr ? "كل الطلبات" : "All" },
            { id: "new", label: isAr ? "جديد" : "New" },
            { id: "in_progress", label: isAr ? "قيد المراجعة" : "In Progress" },
            { id: "contacted", label: isAr ? "تم التواصل" : "Contacted" },
            { id: "completed", label: isAr ? "مكتمل" : "Completed" },
            { id: "cancelled", label: isAr ? "ملغي" : "Cancelled" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-sharp px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? "bg-brand-primary text-brand-bg"
                  : "bg-brand-secondary/10 text-brand-secondary hover:bg-brand-secondary/20"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Count */}
      <div className="flex items-center justify-between text-xs text-brand-text/60">
        <span>
          {isAr
            ? `إجمالي الطلبات: ${orders.length} (المعروض: ${filtered.length})`
            : `Total Orders: ${orders.length} (Showing: ${filtered.length})`}
        </span>
      </div>

      {/* Table of Orders */}
      {filtered.length === 0 ? (
        <div className="rounded-sharp border border-dashed border-brand-secondary/30 bg-white p-12 text-center text-brand-text/60">
          <ShoppingBag size={40} className="mx-auto mb-3 text-brand-secondary/40" />
          <p className="text-base font-semibold">
            {isAr ? "لا توجد طلبات توريد حالياً" : "No supply order requests found"}
          </p>
          <p className="mt-1 text-xs text-brand-text/50">
            {isAr
              ? "ستظهر هنا أي طلبات بضائع واستيراد يقدمها التجار والبائعون."
              : "Supply orders submitted by traders and merchants will appear here."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-sharp border border-brand-secondary/15 bg-white shadow-sm">
          <table className="w-full text-start text-sm" dir={isAr ? "rtl" : "ltr"}>
            <thead>
              <tr className="border-b border-brand-secondary/15 bg-brand-secondary/5 text-xs uppercase tracking-wider text-brand-text/70">
                <th className="px-5 py-3.5 text-start font-bold">{isAr ? "التاجر والاتصال" : "Trader & Contact"}</th>
                <th className="px-5 py-3.5 text-start font-bold">{isAr ? "المستورد المطلوب" : "Target Importer"}</th>
                <th className="px-5 py-3.5 text-start font-bold">{isAr ? "البضائع المطلوبة" : "Requested Goods"}</th>
                <th className="px-5 py-3.5 text-start font-bold">{isAr ? "التاريخ" : "Date"}</th>
                <th className="px-5 py-3.5 text-start font-bold">{isAr ? "الحالة" : "Status"}</th>
                <th className="px-5 py-3.5 text-center font-bold">{isAr ? "الإجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-secondary/10">
              {filtered.map((ord) => {
                const statusInfo = getStatusInfo(ord.status);

                return (
                  <tr key={ord.id} className="hover:bg-brand-secondary/5 transition-colors">
                    {/* Trader & Contact */}
                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-bold text-brand-text">{ord.trader_name}</span>
                        <div className="flex items-center gap-2 text-xs">
                          <a
                            href={`tel:${ord.trader_phone}`}
                            className="inline-flex items-center gap-1 text-brand-primary hover:underline font-mono"
                          >
                            <Phone size={12} />
                            <span>{ord.trader_phone}</span>
                          </a>
                          {(ord.trader_whatsapp || ord.trader_phone) && (
                            <a
                              href={`https://wa.me/${(ord.trader_whatsapp || ord.trader_phone).replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#25D366] hover:underline"
                              title="Chat on WhatsApp"
                            >
                              <MessageCircle size={13} />
                              <span>{isAr ? "واتساب" : "WhatsApp"}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Target Importer */}
                    <td className="px-5 py-4">
                      <div className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-secondary/10 px-2.5 py-1 text-xs font-semibold text-brand-secondary">
                        <Building2 size={13} className="text-brand-primary" />
                        <span>{ord.importer_name}</span>
                      </div>
                    </td>

                    {/* Requested Items */}
                    <td className="px-5 py-4 max-w-xs">
                      <p className="line-clamp-2 text-xs text-brand-text/80 leading-relaxed font-medium">
                        {ord.items_description}
                      </p>
                      {ord.quantity_notes && (
                        <span className="block text-[11px] text-brand-text/50 mt-0.5 truncate">
                          {isAr ? `الكمية: ${ord.quantity_notes}` : `Qty: ${ord.quantity_notes}`}
                        </span>
                      )}
                    </td>

                    {/* Date */}
                    <td className="px-5 py-4 text-xs text-brand-text/60 whitespace-nowrap">
                      {new Date(ord.created_at).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>

                    {/* Status Dropdown */}
                    <td className="px-5 py-4">
                      <select
                        value={ord.status}
                        disabled={pending}
                        onChange={(e) =>
                          handleStatusChange(ord.id, e.target.value as ImporterOrderStatus)
                        }
                        className={`rounded-sharp border px-2.5 py-1 text-xs font-semibold outline-none cursor-pointer ${statusInfo.color}`}
                      >
                        <option value="new">{isAr ? "طلب جديد" : "New"}</option>
                        <option value="in_progress">{isAr ? "قيد المراجعة" : "In Progress"}</option>
                        <option value="contacted">{isAr ? "تم التواصل" : "Contacted"}</option>
                        <option value="completed">{isAr ? "مكتمل" : "Completed"}</option>
                        <option value="cancelled">{isAr ? "ملغي" : "Cancelled"}</option>
                      </select>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => showOrderDetails(ord)}
                          className="text-brand-secondary hover:text-brand-primary transition-colors p-1"
                          title={isAr ? "عرض التفاصيل" : "View Details"}
                        >
                          <Eye size={17} />
                        </button>
                        <DeleteButton
                          id={ord.id}
                          locale={locale}
                          kind="generic"
                          action={deleteImporterOrder}
                          dict={deleteDialogDict}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
