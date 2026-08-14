"use client";

import { useState } from "react";
import { Plus, Trash2, X, Layers } from "lucide-react";
import type { ProductVariantGroup } from "@/lib/catalog";

interface VariantEditorProps {
  initialVariants?: ProductVariantGroup[] | null;
  locale?: string;
}

export function VariantEditor({
  initialVariants,
  locale = "ar",
}: VariantEditorProps) {
  const isAr = locale === "ar";
  const [groups, setGroups] = useState<ProductVariantGroup[]>(() => {
    if (initialVariants && Array.isArray(initialVariants)) {
      return initialVariants;
    }
    return [];
  });

  const [newValueInputs, setNewValueInputs] = useState<Record<number, string>>({});

  const addGroup = (name_ar = "", name_en = "") => {
    setGroups((prev) => [
      ...prev,
      {
        name_ar: name_ar || (isAr ? "المقاس" : "Size"),
        name_en: name_en || "Size",
        values: [],
      },
    ]);
  };

  const removeGroup = (index: number) => {
    setGroups((prev) => prev.filter((_, i) => i !== index));
  };

  const updateGroupName = (index: number, name_ar: string, name_en?: string) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === index
          ? { ...g, name_ar, name_en: name_en ?? g.name_en }
          : g,
      ),
    );
  };

  const addValue = (groupIndex: number) => {
    const val = (newValueInputs[groupIndex] || "").trim();
    if (!val) return;
    setGroups((prev) =>
      prev.map((g, i) =>
        i === groupIndex
          ? { ...g, values: g.values.includes(val) ? g.values : [...g.values, val] }
          : g,
      ),
    );
    setNewValueInputs((prev) => ({ ...prev, [groupIndex]: "" }));
  };

  const removeValue = (groupIndex: number, valueIndex: number) => {
    setGroups((prev) =>
      prev.map((g, i) =>
        i === groupIndex
          ? { ...g, values: g.values.filter((_, vi) => vi !== valueIndex) }
          : g,
      ),
    );
  };

  // Preset quick templates
  const presets = [
    { ar: "المقاس", en: "Size", defaults: ["S", "M", "L", "XL"] },
    { ar: "الحجم / السعة", en: "Capacity", defaults: ["1 لتر", "2 لتر", "3 لتر"] },
    { ar: "اللون", en: "Color", defaults: ["أسود", "فضي", "أبيض"] },
    { ar: "الشكل / الموديل", en: "Model", defaults: [] },
  ];

  // Clean empty groups for output
  const validGroups = groups.filter(
    (g) => g.name_ar.trim() !== "" && g.values.length > 0,
  );

  return (
    <div className="flex flex-col gap-4 rounded-sharp border border-brand-secondary/15 bg-brand-bg/50 p-4">
      {/* Hidden input with JSON output */}
      <input
        type="hidden"
        name="variants"
        value={validGroups.length > 0 ? JSON.stringify(validGroups) : ""}
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers size={18} className="text-brand-primary" />
          <span className="font-semibold text-brand-text">
            {isAr ? "خيارات ومقاسات المنتج (اختياري)" : "Product Variants / Sizes (Optional)"}
          </span>
        </div>
        <span className="text-xs text-brand-text/50">
          {isAr
            ? "أضف أحجام أو مقاسات مختلفة لنفس المنتج"
            : "Add sizes, capacities, or colors for this product"}
        </span>
      </div>

      {groups.length === 0 && (
        <div className="flex flex-col gap-3 py-2">
          <p className="text-xs text-brand-text/60">
            {isAr
              ? "إذا كان للمنتج أكثر من حجم أو مقاس أو شكل، يمكنك إضافتها هنا بدلاً من إنشاء منتج جديد."
              : "If this product has multiple sizes or options, you can add them here instead of creating new products."}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-brand-text/70">
              {isAr ? "إضافة سريعة:" : "Quick add:"}
            </span>
            {presets.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setGroups((prev) => [
                    ...prev,
                    {
                      name_ar: p.ar,
                      name_en: p.en,
                      values: p.defaults,
                    },
                  ]);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-brand-secondary/25 bg-white px-3 py-1 text-xs text-brand-text hover:border-brand-primary hover:text-brand-primary transition-colors"
              >
                <Plus size={12} />
                {isAr ? p.ar : p.en}
              </button>
            ))}
          </div>
        </div>
      )}

      {groups.length > 0 && (
        <div className="flex flex-col gap-4">
          {groups.map((group, gIdx) => (
            <div
              key={gIdx}
              className="flex flex-col gap-3 rounded-sharp border border-brand-secondary/20 bg-white p-3 shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-medium text-brand-text/60 mb-0.5 block">
                      {isAr ? "اسم المتغير (عربي) - مثل: المقاس، الحجم، اللون" : "Option Name (Arabic)"}
                    </label>
                    <input
                      type="text"
                      value={group.name_ar}
                      onChange={(e) => updateGroupName(gIdx, e.target.value)}
                      placeholder={isAr ? "مثال: المقاس أو الحجم" : "e.g. المقاس"}
                      className="w-full rounded-sharp border border-brand-secondary/25 px-2.5 py-1.5 text-xs text-brand-text outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-brand-text/60 mb-0.5 block">
                      {isAr ? "اسم المتغير (إنجليزي - اختياري)" : "Option Name (English)"}
                    </label>
                    <input
                      type="text"
                      value={group.name_en || ""}
                      onChange={(e) => updateGroupName(gIdx, group.name_ar, e.target.value)}
                      placeholder="e.g. Size, Capacity, Color"
                      className="w-full rounded-sharp border border-brand-secondary/25 px-2.5 py-1.5 text-xs text-brand-text outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeGroup(gIdx)}
                  className="p-1 text-red-500 hover:text-red-700 transition-colors self-center"
                  title={isAr ? "حذف المتغير" : "Remove variant"}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Values / Chips */}
              <div className="flex flex-col gap-2 border-t border-brand-secondary/10 pt-2">
                <span className="text-[11px] font-semibold text-brand-text">
                  {isAr ? "القيم المتاحة (المقاسات أو الأحجام):" : "Available values:"}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  {group.values.map((val, vIdx) => (
                    <span
                      key={vIdx}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/10 px-3 py-1 text-xs font-semibold text-brand-primary"
                    >
                      {val}
                      <button
                        type="button"
                        onClick={() => removeValue(gIdx, vIdx)}
                        className="rounded-full hover:bg-brand-primary/20 p-0.5 text-brand-primary transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}

                  {/* Add value input */}
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={newValueInputs[gIdx] || ""}
                      onChange={(e) =>
                        setNewValueInputs((prev) => ({
                          ...prev,
                          [gIdx]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addValue(gIdx);
                        }
                      }}
                      placeholder={isAr ? "اكتب قيمة واضغط إضافة" : "Value (e.g. 500ml)"}
                      className="rounded-sharp border border-brand-secondary/25 px-2.5 py-1 text-xs text-brand-text outline-none focus:border-brand-primary w-36"
                    />
                    <button
                      type="button"
                      onClick={() => addValue(gIdx)}
                      className="rounded-sharp bg-brand-secondary px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-primary transition-colors"
                    >
                      {isAr ? "إضافة" : "Add"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() => addGroup()}
            className="inline-flex items-center gap-1.5 self-start rounded-sharp border border-dashed border-brand-secondary/30 px-3 py-1.5 text-xs font-semibold text-brand-secondary hover:border-brand-primary hover:text-brand-primary transition-colors"
          >
            <Plus size={14} />
            {isAr ? "إضافة متغير آخر" : "Add another option group"}
          </button>
        </div>
      )}
    </div>
  );
}
