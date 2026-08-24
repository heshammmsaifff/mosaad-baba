"use client";

import { useActionState, useEffect } from "react";
import Swal from "sweetalert2";
import { saveImporter, type FormState } from "@/lib/importer-actions";
import { ImageUploader } from "@/components/dashboard/image-uploader";
import { SaveButton } from "@/components/dashboard/save-button";
import type { Importer } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-sm text-brand-text outline-none focus:border-brand-primary";

export function ImporterForm({
  locale,
  dict,
  importer,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  importer?: Importer;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveImporter,
    {},
  );

  const isAr = locale === "ar";
  const fields = (dict as any).importerFields ?? {
    nameAr: "اسم الشركة / المستورد (بالعربية)",
    nameEn: "اسم الشركة / المستورد (بالإنجليزية)",
    descAr: "الوصف والنبذة التعريفية (بالعربية)",
    descEn: "الوصف والنبذة التعريفية (بالإنجليزية)",
    specialtiesAr: "المنتجات المتخصص في استيرادها (بالعربية)",
    specialtiesEn: "المنتجات المتخصص في استيرادها (بالإنجليزية)",
    specialtiesHint: "مثال: أدوات منزلية، أجهزة كهربائية، أطقم حلل جرانيت، مستلزمات مطبخ",
    images: "صور المستورد / الشركة (صورة أو صورتين كحد أقصى)",
    phone: "رقم الهاتف",
    whatsapp: "رقم الواتساب",
    email: "البريد الإلكتروني",
    website: "الموقع الإلكتروني / صفحة الشركة",
    active: "مفعّل (يظهر للتجار والبائعين)",
    sortOrder: "الترتيب",
  };

  useEffect(() => {
    if (state.ok) {
      Swal.fire({
        toast: true,
        position: "top",
        icon: "success",
        title: dict.saved,
        showConfirmButton: false,
        timer: 1800,
      });
      onSaved();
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

  const existingImages = (importer?.images ?? []).map((url) => ({ url }));

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      {importer && <input type="hidden" name="id" value={importer.id} />}

      {/* Names */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={fields.nameAr} required>
          <input
            name="name_ar"
            defaultValue={importer?.name_ar ?? ""}
            required
            className={field}
            placeholder={isAr ? "مثال: شركة النور للاستيراد والتجارة" : "e.g. Al Noor Import & Export"}
          />
        </Field>
        <Field label={fields.nameEn}>
          <input
            name="name_en"
            defaultValue={importer?.name_en ?? ""}
            className={field}
            dir="ltr"
            placeholder="e.g. Al Noor Import & Export"
          />
        </Field>
      </div>

      {/* Specialties */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={fields.specialtiesAr} required hint={fields.specialtiesHint}>
          <input
            name="specialties_ar"
            defaultValue={importer?.specialties_ar ?? ""}
            required
            className={field}
            placeholder={isAr ? "أدوات منزلية، أجهزة كهربائية، أواني طهي" : "Home appliances, Cookware"}
          />
        </Field>
        <Field label={fields.specialtiesEn}>
          <input
            name="specialties_en"
            defaultValue={importer?.specialties_en ?? ""}
            className={field}
            dir="ltr"
            placeholder="Home appliances, Kitchenware, Cookware"
          />
        </Field>
      </div>

      {/* Descriptions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={fields.descAr} required>
          <textarea
            name="description_ar"
            defaultValue={importer?.description_ar ?? ""}
            required
            rows={4}
            className={field}
            placeholder={isAr ? "اكتب نبذة مفصلة عن المستورد، خبرته، جودة بضائعه، ومقره الرئيسي..." : "Write detailed description..."}
          />
        </Field>
        <Field label={fields.descEn}>
          <textarea
            name="description_en"
            defaultValue={importer?.description_en ?? ""}
            rows={4}
            className={field}
            dir="ltr"
            placeholder="Detailed description of the importer and their products..."
          />
        </Field>
      </div>

      {/* Images (max 2) */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">
          {fields.images}
        </span>
        <ImageUploader
          existing={existingImages}
          max={2}
          locale={locale}
        />
      </div>

      {/* Contact Channels */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={fields.phone}>
          <input
            name="phone"
            type="tel"
            defaultValue={importer?.phone ?? ""}
            dir="ltr"
            className={field}
            placeholder="+20 100 000 0000"
          />
        </Field>
        <Field label={fields.whatsapp}>
          <input
            name="whatsapp"
            type="tel"
            defaultValue={importer?.whatsapp ?? ""}
            dir="ltr"
            className={field}
            placeholder="01000000000"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={fields.email}>
          <input
            name="email"
            type="email"
            defaultValue={importer?.email ?? ""}
            dir="ltr"
            className={field}
            placeholder="importer@example.com"
          />
        </Field>
        <Field label={fields.website}>
          <input
            name="website"
            type="url"
            defaultValue={importer?.website ?? ""}
            dir="ltr"
            className={field}
            placeholder="https://..."
          />
        </Field>
      </div>

      {/* Sort order & Active / Pinned toggles */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-brand-text">{fields.sortOrder}:</span>
          <input
            name="sort_order"
            type="number"
            defaultValue={importer?.sort_order ?? 0}
            className="w-24 rounded-sharp border border-brand-secondary/25 bg-white px-3 py-1.5 text-sm text-brand-text outline-none focus:border-brand-primary"
          />
        </div>

        <div className="flex items-center gap-6">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-brand-text">
            <input
              type="checkbox"
              name="is_pinned"
              defaultChecked={importer ? importer.is_pinned : false}
              className="h-4 w-4 rounded accent-brand-primary"
            />
            <span>{isAr ? "📌 تثبيت في الأعلى (Top)" : "📌 Pin to Top"}</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-brand-text">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked={importer ? importer.is_active : true}
              className="h-4 w-4 rounded accent-brand-primary"
            />
            {fields.active}
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-3">
        <SaveButton pending={pending} locale={locale} label={dict.save} />
        <button
          type="button"
          onClick={onCancel}
          className="rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg text-sm"
        >
          {dict.cancel}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-brand-text">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
      {hint && <span className="text-[11px] text-brand-text/50">{hint}</span>}
    </label>
  );
}
