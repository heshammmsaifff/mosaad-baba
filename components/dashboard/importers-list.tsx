"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, Building2, Phone, Mail, Globe, MessageCircle, Eye, EyeOff, Pin } from "lucide-react";
import Swal from "sweetalert2";
import { ImporterFormModal } from "@/components/dashboard/importer-form-modal";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { deleteImporter, toggleImporterActive, toggleImporterPinned } from "@/lib/importer-actions";
import type { Importer } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

export function ImportersList({
  locale,
  importers,
  dict,
}: {
  locale: string;
  importers: Importer[];
  dict: Dictionary["dashboard"];
}) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const isAr = locale === "ar";

  const deleteDialogDict = {
    title: isAr ? "حذف المستورد" : "Delete Importer",
    productText: "",
    categoryText: "",
    couponText: isAr
      ? "هل أنت متأكد من حذف هذا المستورد؟ لا يمكن التراجع عن هذا الإجراء."
      : "Are you sure you want to delete this importer? This action cannot be undone.",
    confirm: isAr ? "نعم، احذف" : "Yes, delete",
    cancel: isAr ? "إلغاء" : "Cancel",
    deleted: isAr ? "تم حذف المستورد بنجاح" : "Importer deleted successfully",
    categoryHasProducts: "",
    error: isAr ? "فشل حذف المستورد" : "Failed to delete importer",
  };

  const filtered = importers.filter((imp) => {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      imp.name_ar?.toLowerCase().includes(q) ||
      imp.name_en?.toLowerCase().includes(q) ||
      imp.specialties_ar?.toLowerCase().includes(q) ||
      imp.specialties_en?.toLowerCase().includes(q) ||
      imp.description_ar?.toLowerCase().includes(q)
    );
  });

  const handleToggle = (id: string, current: boolean) => {
    startTransition(async () => {
      const res = await toggleImporterActive(id, !current, locale);
      if (res.ok) {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "success",
          title: !current
            ? isAr ? "تم تفعيل المستورد" : "Importer activated"
            : isAr ? "تم إخفاء المستورد" : "Importer hidden",
          showConfirmButton: false,
          timer: 1500,
        });
        router.refresh();
      } else {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: res.error || (isAr ? "حدث خطأ" : "Error"),
          showConfirmButton: false,
          timer: 3000,
        });
      }
    });
  };

  const handlePin = (id: string, currentPinned: boolean) => {
    startTransition(async () => {
      const res = await toggleImporterPinned(id, !currentPinned, locale);
      if (res.ok) {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "success",
          title: !currentPinned
            ? isAr ? "تم تثبيت المستورد في الأعلى 📌" : "Importer pinned to top 📌"
            : isAr ? "تم إلغاء التثبيت" : "Importer unpinned",
          showConfirmButton: false,
          timer: 1500,
        });
        router.refresh();
      } else {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: res.error || (isAr ? "حدث خطأ" : "Error"),
          showConfirmButton: false,
          timer: 3000,
        });
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            size={18}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-brand-text/40"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? "ابحث باسم المستورد أو المنتجات..." : "Search by name or products..."}
            className="w-full rounded-sharp border border-brand-secondary/20 bg-white ps-10 pe-4 py-2.5 text-sm text-brand-text outline-none focus:border-brand-primary"
          />
        </div>
        <ImporterFormModal locale={locale} dict={dict} />
      </div>

      {/* Importers Count */}
      <div className="flex items-center justify-between text-xs text-brand-text/60">
        <span>
          {isAr
            ? `إجمالي المستوردين: ${importers.length} (المعروض: ${filtered.length})`
            : `Total Importers: ${importers.length} (Showing: ${filtered.length})`}
        </span>
      </div>

      {/* Importers Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-sharp border border-dashed border-brand-secondary/30 bg-white p-12 text-center text-brand-text/60">
          <Building2 size={40} className="mx-auto mb-3 text-brand-secondary/40" />
          <p className="text-base font-semibold">
            {isAr ? "لا يوجد مستوردين حالياً" : "No importers found"}
          </p>
          <p className="mt-1 text-xs text-brand-text/50">
            {isAr
              ? "أضف أول مستورد لمشاركته مع التجار والبائعين المعتمدين."
              : "Add your first importer to share with verified merchants and sellers."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((imp) => {
            const hasImages = imp.images && imp.images.length > 0;
            const specialtiesList = (isAr ? imp.specialties_ar : (imp.specialties_en || imp.specialties_ar))
              ?.split(/[,،]/)
              .map((s) => s.trim())
              .filter(Boolean);

            return (
              <div
                key={imp.id}
                className={`flex flex-col justify-between rounded-sharp border bg-white p-5 transition-all shadow-sm ${
                  imp.is_active
                    ? "border-brand-secondary/20 hover:border-brand-primary"
                    : "border-dashed border-brand-secondary/30 opacity-75 bg-brand-bg/40"
                }`}
              >
                <div>
                  {/* Images preview */}
                  <div className="mb-4">
                    {hasImages ? (
                      <div className={`grid gap-2 ${imp.images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                        {imp.images.slice(0, 2).map((img, idx) => (
                          <div
                            key={idx}
                            className="relative aspect-video w-full overflow-hidden rounded-sharp border border-brand-secondary/15 bg-brand-bg"
                          >
                            <Image
                              src={img}
                              alt={imp.name_ar}
                              fill
                              sizes="(max-width: 768px) 50vw, 25vw"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex aspect-video w-full items-center justify-center rounded-sharp border border-brand-secondary/10 bg-brand-bg text-brand-secondary/40">
                        <Building2 size={36} />
                      </div>
                    )}
                  </div>

                  {/* Title & Status */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-bold text-base text-brand-text">
                          {isAr ? imp.name_ar : (imp.name_en || imp.name_ar)}
                        </h3>
                        {imp.is_pinned && (
                          <span className="inline-flex items-center gap-1 rounded-sharp bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            <Pin size={10} className="fill-amber-600" />
                            {isAr ? "مثبت في الأعلى" : "Pinned"}
                          </span>
                        )}
                      </div>
                      {imp.name_en && isAr && (
                        <span className="block text-xs font-mono text-brand-text/50" dir="ltr">
                          {imp.name_en}
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-sharp px-2 py-0.5 text-[11px] font-semibold ${
                        imp.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {imp.is_active
                        ? isAr ? "مفعّل" : "Active"
                        : isAr ? "مخفي" : "Hidden"}
                    </span>
                  </div>

                  {/* Specialties Badges */}
                  <div className="mb-3">
                    <span className="block text-[11px] font-semibold text-brand-secondary mb-1.5">
                      {isAr ? "المنتجات المتخصص بها:" : "Specialties:"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {specialtiesList.map((spec, i) => (
                        <span
                          key={i}
                          className="rounded-sharp bg-brand-primary/10 px-2 py-0.5 text-[11px] font-medium text-brand-primary"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Description snippet */}
                  <p className="line-clamp-3 text-xs text-brand-text/70 leading-relaxed mb-4">
                    {isAr ? imp.description_ar : (imp.description_en || imp.description_ar)}
                  </p>

                  {/* Contact channels info */}
                  <div className="flex flex-wrap gap-3 text-xs text-brand-text/60 border-t border-brand-secondary/10 pt-3 mb-4">
                    {imp.phone && (
                      <span className="flex items-center gap-1">
                        <Phone size={13} className="text-brand-secondary" />
                        <span dir="ltr">{imp.phone}</span>
                      </span>
                    )}
                    {imp.whatsapp && (
                      <span className="flex items-center gap-1 text-[#25D366]">
                        <MessageCircle size={13} />
                        <span dir="ltr">{imp.whatsapp}</span>
                      </span>
                    )}
                    {imp.email && (
                      <span className="flex items-center gap-1">
                        <Mail size={13} className="text-brand-secondary" />
                        <span className="truncate max-w-[130px]">{imp.email}</span>
                      </span>
                    )}
                    {imp.website && (
                      <span className="flex items-center gap-1">
                        <Globe size={13} className="text-brand-secondary" />
                        <a
                          href={imp.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand-primary hover:underline truncate max-w-[130px]"
                        >
                          {imp.website.replace(/^https?:\/\//, "")}
                        </a>
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between border-t border-brand-secondary/15 pt-3 gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handlePin(imp.id, imp.is_pinned)}
                      title={imp.is_pinned ? (isAr ? "إلغاء التثبيت" : "Unpin") : (isAr ? "تثبيت في الأعلى" : "Pin to top")}
                      className={`inline-flex items-center gap-1 rounded-sharp border px-2 py-1 text-xs font-medium transition-colors ${
                        imp.is_pinned
                          ? "border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-brand-secondary/20 text-brand-secondary hover:bg-brand-secondary/10"
                      }`}
                    >
                      <Pin size={13} className={imp.is_pinned ? "fill-amber-600" : ""} />
                      <span>{imp.is_pinned ? (isAr ? "مثبت" : "تثبيت") : (isAr ? "تثبيت" : "Pin")}</span>
                    </button>

                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleToggle(imp.id, imp.is_active)}
                      title={imp.is_active ? (isAr ? "إخفاء" : "Hide") : (isAr ? "تفعيل" : "Activate")}
                      className={`inline-flex items-center gap-1 rounded-sharp border px-2 py-1 text-xs font-medium transition-colors ${
                        imp.is_active
                          ? "border-brand-secondary/20 text-brand-secondary hover:bg-brand-secondary/10"
                          : "border-brand-primary text-brand-primary hover:bg-brand-primary/10"
                      }`}
                    >
                      {imp.is_active ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{imp.is_active ? (isAr ? "إخفاء" : "Hide") : (isAr ? "تفعيل" : "Activate")}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <ImporterFormModal locale={locale} dict={dict} importer={imp} />
                    <DeleteButton
                      id={imp.id}
                      locale={locale}
                      kind="coupon"
                      action={deleteImporter}
                      dict={deleteDialogDict}
                    />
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
