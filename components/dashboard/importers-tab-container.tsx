"use client";

import { useState } from "react";
import { Building2, ShoppingBag } from "lucide-react";
import { ImportersList } from "@/components/dashboard/importers-list";
import { ImporterOrdersList } from "@/components/dashboard/importer-orders-list";
import type { Importer, ImporterOrder } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

export function ImportersTabContainer({
  locale,
  importers,
  orders,
  dict,
}: {
  locale: string;
  importers: Importer[];
  orders: ImporterOrder[];
  dict: Dictionary["dashboard"];
}) {
  const [activeTab, setActiveTab] = useState<"importers" | "orders">("importers");
  const isAr = locale === "ar";
  const newOrdersCount = orders.filter((o) => o.status === "new").length;

  return (
    <div className="flex flex-col gap-6">
      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-brand-secondary/20 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab("importers")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition-colors ${
            activeTab === "importers"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-text/60 hover:text-brand-text"
          }`}
        >
          <Building2 size={17} />
          <span>{isAr ? "دليل المستوردين والشركات" : "Importers Directory"}</span>
          <span className="rounded-full bg-brand-secondary/10 px-2 py-0.5 text-xs text-brand-secondary">
            {importers.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("orders")}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-bold transition-colors ${
            activeTab === "orders"
              ? "border-brand-primary text-brand-primary"
              : "border-transparent text-brand-text/60 hover:text-brand-text"
          }`}
        >
          <ShoppingBag size={17} />
          <span>{isAr ? "طلبات بضائع التجار" : "Trader Supply Orders"}</span>
          {newOrdersCount > 0 ? (
            <span className="rounded-full bg-brand-primary px-2 py-0.5 text-xs font-bold text-brand-bg animate-pulse">
              {newOrdersCount} {isAr ? "جديد" : "new"}
            </span>
          ) : (
            <span className="rounded-full bg-brand-secondary/10 px-2 py-0.5 text-xs text-brand-secondary">
              {orders.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "importers" ? (
        <ImportersList locale={locale} importers={importers} dict={dict} />
      ) : (
        <ImporterOrdersList locale={locale} orders={orders} dict={dict} />
      )}
    </div>
  );
}
