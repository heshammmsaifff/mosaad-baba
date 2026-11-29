"use client";

import { useState } from "react";
import Link from "@/components/market/market-link";
import {
  Building2,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Phone,
  MessageCircle,
  AlertCircle,
  XCircle,
  ExternalLink,
  Package,
  Calendar,
  Sparkles,
} from "lucide-react";
import type { ImporterOrder, ImporterOrderStatus } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

export function MyImporterOrdersList({
  locale,
  orders,
  dict,
}: {
  locale: string;
  orders: ImporterOrder[];
  dict: Dictionary["dashboard"];
}) {
  const [filter, setFilter] = useState<string>("all");
  const isAr = locale === "ar";

  const getStepProgress = (status: ImporterOrderStatus) => {
    switch (status) {
      case "new":
        return 1;
      case "in_progress":
        return 2;
      case "contacted":
        return 3;
      case "completed":
        return 4;
      case "cancelled":
        return -1;
      default:
        return 1;
    }
  };

  const steps = [
    { num: 1, label: isAr ? "تم استلام الطلب" : "Order Received" },
    { num: 2, label: isAr ? "قيد المراجعة" : "Under Review" },
    { num: 3, label: isAr ? "جاري التنسيق والتواصل" : "Coordinating" },
    { num: 4, label: isAr ? "تم التوريد والتنفيذ" : "Completed" },
  ];

  const filtered = orders.filter((o) => {
    if (filter === "all") return true;
    return o.status === filter;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-sharp border border-brand-secondary/15 bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-arabic text-xl font-bold text-brand-text">
            {isAr ? "متابعة طلبات التوريد والبضائع" : "Track Supply Orders"}
          </h2>
          <p className="text-xs text-brand-text/60 mt-1">
            {isAr
              ? "تابع حالة البضائع والمنتجات التي طلبت توريدها من كبار المستوردين والشركات."
              : "Track the real-time status of commercial goods requested from verified importers."}
          </p>
        </div>

        <Link
          href={`/${locale}/importers`}
          className="inline-flex items-center justify-center gap-2 rounded-sharp bg-brand-primary px-5 py-2.5 text-xs font-bold text-brand-bg transition-colors hover:bg-brand-secondary shrink-0 shadow-sm"
        >
          <Building2 size={16} />
          <span>{isAr ? "تصفح المستوردين وطلب بضاعة" : "Browse Importers Directory"}</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-brand-secondary/15 pb-3">
        {[
          { id: "all", label: isAr ? "جميع الطلبات" : "All Orders", count: orders.length },
          { id: "new", label: isAr ? "جديدة" : "New", count: orders.filter((o) => o.status === "new").length },
          { id: "in_progress", label: isAr ? "قيد المراجعة" : "In Review", count: orders.filter((o) => o.status === "in_progress").length },
          { id: "contacted", label: isAr ? "جاري التنسيق" : "Contacted", count: orders.filter((o) => o.status === "contacted").length },
          { id: "completed", label: isAr ? "مكتملة" : "Completed", count: orders.filter((o) => o.status === "completed").length },
          { id: "cancelled", label: isAr ? "ملغاة" : "Cancelled", count: orders.filter((o) => o.status === "cancelled").length },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-sharp px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === tab.id
                ? "bg-brand-primary text-brand-bg"
                : "bg-brand-secondary/10 text-brand-secondary hover:bg-brand-secondary/20"
            }`}
          >
            <span>{tab.label}</span>
            <span className="rounded-full bg-black/10 px-1.5 py-0.2 text-[10px]">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="rounded-sharp border border-dashed border-brand-secondary/30 bg-white p-14 text-center text-brand-text/60">
          <ShoppingBag size={44} className="mx-auto mb-3 text-brand-secondary/40" />
          <h3 className="text-base font-bold text-brand-text mb-1">
            {isAr ? "لا توجد طلبات توريد في هذا القسم" : "No supply orders found"}
          </h3>
          <p className="text-xs text-brand-text/50 max-w-sm mx-auto mb-5">
            {isAr
              ? "يمكنك تصفح دليل المستوردين واختيار أي مستورد وتقديم طلب توريد للبضائع التي تحتاجها."
              : "Browse the importers directory and submit supply requests for the goods you need."}
          </p>
          <Link
            href={`/${locale}/importers`}
            className="inline-flex items-center gap-2 rounded-sharp bg-brand-primary px-6 py-2.5 text-xs font-bold text-brand-bg hover:bg-brand-secondary transition-colors"
          >
            <Building2 size={15} />
            <span>{isAr ? "دليل المستوردين المعتمدين" : "Importers Directory"}</span>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {filtered.map((ord) => {
            const progress = getStepProgress(ord.status);
            const isCancelled = ord.status === "cancelled";

            return (
              <div
                key={ord.id}
                className="flex flex-col rounded-sharp border border-brand-secondary/20 bg-white p-6 shadow-sm transition-all hover:border-brand-primary/40"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-brand-secondary/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
                      <Building2 size={20} />
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-brand-secondary uppercase tracking-wider block">
                        {isAr ? "طلب توريد من المستورد" : "Target Importer"}
                      </span>
                      <h3 className="font-bold text-base text-brand-text">
                        {ord.importer_name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-brand-text/60">
                    <span className="flex items-center gap-1">
                      <Calendar size={13} className="text-brand-secondary" />
                      <span>
                        {new Date(ord.created_at).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Stepper Progress Bar */}
                <div className="py-6 border-b border-brand-secondary/10">
                  {isCancelled ? (
                    <div className="flex items-center gap-2.5 rounded-sharp bg-red-50 border border-red-200 p-3.5 text-xs text-red-700 font-semibold">
                      <XCircle size={18} className="text-red-600 shrink-0" />
                      <span>
                        {isAr
                          ? "تم إلغاء هذا الطلب. إذا كان لديك استفسار يرجى التواصل مع إدارة مسعد بابا."
                          : "This order request has been cancelled. Contact support for inquiries."}
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-xs font-bold text-brand-text mb-4 block">
                        {isAr ? "مراحل تقدم الطلب:" : "Order Progress:"}
                      </span>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {steps.map((step) => {
                          const isDone = progress >= step.num;
                          const isCurrent = progress === step.num;

                          return (
                            <div
                              key={step.num}
                              className={`flex flex-col p-3 rounded-sharp border transition-all ${
                                isCurrent
                                  ? "border-brand-primary bg-brand-primary/5 shadow-sm"
                                  : isDone
                                    ? "border-green-300 bg-green-50/50"
                                    : "border-brand-secondary/15 bg-brand-bg/40 opacity-60"
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1.5">
                                <span
                                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                                    isDone
                                      ? "bg-green-600 text-white"
                                      : "bg-brand-secondary/20 text-brand-secondary"
                                  }`}
                                >
                                  {isDone ? <CheckCircle2 size={14} /> : step.num}
                                </span>
                                {isCurrent && (
                                  <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold bg-brand-primary text-brand-bg">
                                    <Clock size={10} />
                                    {isAr ? "الحالي" : "Current"}
                                  </span>
                                )}
                              </div>
                              <span
                                className={`text-xs font-semibold ${
                                  isCurrent
                                    ? "text-brand-primary"
                                    : isDone
                                      ? "text-green-800"
                                      : "text-brand-text/60"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Details Section */}
                <div className="pt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <span className="text-xs font-bold text-brand-secondary mb-1 block">
                      {isAr ? "البضائع والمنتجات المطلوبة:" : "Requested Goods:"}
                    </span>
                    <div className="p-3 bg-brand-bg/50 rounded-sharp border border-brand-secondary/10 text-xs text-brand-text leading-relaxed whitespace-pre-wrap">
                      {ord.items_description}
                    </div>
                  </div>

                  {ord.quantity_notes && (
                    <div>
                      <span className="text-xs font-bold text-brand-secondary mb-1 block">
                        {isAr ? "الكميات والملاحظات:" : "Quantities & Notes:"}
                      </span>
                      <div className="p-3 bg-brand-bg/50 rounded-sharp border border-brand-secondary/10 text-xs text-brand-text leading-relaxed whitespace-pre-wrap">
                        {ord.quantity_notes}
                      </div>
                    </div>
                  )}
                </div>

                {/* Admin notes if any */}
                {ord.admin_notes && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-sharp border border-blue-200 text-xs text-blue-800">
                    <strong className="block mb-1">{isAr ? "ملاحظة من إدارة مسعد بابا:" : "Note from Mosaad Baba Admin:"}</strong>
                    <p>{ord.admin_notes}</p>
                  </div>
                )}

                {/* Footer contact info */}
                <div className="mt-5 pt-4 border-t border-brand-secondary/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-brand-text/60">
                    <span>
                      {isAr ? "رقم الاتصال المسجل:" : "Contact Phone:"}{" "}
                      <strong className="font-mono text-brand-text">{ord.trader_phone}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href="https://wa.me/201092141964"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-sharp border border-brand-secondary/25 bg-white px-3 py-1.5 text-xs font-semibold text-brand-text hover:border-[#25D366] hover:text-[#25D366] transition-colors"
                    >
                      <MessageCircle size={14} className="text-[#25D366]" />
                      <span>{isAr ? "استفسار عبر واتساب" : "Support on WhatsApp"}</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
