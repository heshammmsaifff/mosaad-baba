"use client";

import { useActionState, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { saveProduct, type FormState } from "@/lib/catalog-actions";
import type { CategoryRow, ProductRow, SubCategoryRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";
import { ImageUploader } from "@/components/dashboard/image-uploader";
import { VideoUploader } from "@/components/dashboard/video-uploader";
import { VariantEditor } from "@/components/dashboard/variant-editor";
import { SaveButton } from "@/components/dashboard/save-button";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

export function ProductForm({
  locale,
  dict,
  categories,
  subcategories,
  product,
  canFeature = true,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  categories: CategoryRow[];
  subcategories: SubCategoryRow[];
  product?: ProductRow & { sub_category_id?: string | null; sku?: string | null };
  canFeature?: boolean;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveProduct,
    {},
  );
  const f = dict.fields;
  const isAr = locale === "ar";

  const [selectedCategory, setSelectedCategory] = useState(product?.category_id ?? "");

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

  const filteredSubcategories = subcategories.filter(
    (sub) => sub.category_id === selectedCategory,
  );

  return (
    <form
      action={formAction}
      className="flex max-h-[80vh] flex-col gap-5 overflow-y-auto px-1 text-sm"
    >
      <input type="hidden" name="locale" value={locale} />
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.nameAr}>
          <input name="name_ar" required defaultValue={product?.name_ar} className={field} />
        </Field>
        <Field label={f.nameEn}>
          <input name="name_en" required defaultValue={product?.name_en} className={field} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.slug}>
          <input name="slug" required defaultValue={product?.slug} className={field} dir="ltr" />
        </Field>
        <Field label={f.sku}>
          <input name="sku" defaultValue={product?.sku ?? ""} className={field} dir="ltr" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={f.price}>
          <input name="price" type="number" step="0.01" min="0" required defaultValue={product?.price} className={field} />
        </Field>
        <Field label={f.comparePrice}>
          <input name="compare_at_price" type="number" step="0.01" min="0" defaultValue={product?.compare_at_price ?? ""} className={field} />
        </Field>
        <Field label={f.stock}>
          <input name="stock" type="number" min="0" defaultValue={product?.stock ?? 0} className={field} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.descAr}>
          <textarea name="description_ar" rows={2} defaultValue={product?.description_ar ?? ""} className={field} />
        </Field>
        <Field label={f.descEn}>
          <textarea name="description_en" rows={2} defaultValue={product?.description_en ?? ""} className={field} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.category}>
          <select
            name="category_id"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={field}
          >
            <option value="">{f.none}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === "ar" ? c.name_ar : c.name_en}
              </option>
            ))}
          </select>
        </Field>

        <Field label={locale === "ar" ? "القسم الفرعي" : "Sub-category"}>
          <select name="sub_category_id" defaultValue={product?.sub_category_id ?? ""} className={field}>
            <option value="">{f.none}</option>
            {filteredSubcategories.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {locale === "ar" ? sub.name_ar : sub.name_en}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* ── Product Variants / Sizes ─────────────────────────────────────── */}
      <VariantEditor
        initialVariants={product?.variants}
        locale={locale}
      />

      {/* ── Image Uploader ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">
          {f.image} ({isAr ? "حتى 5 صور" : "up to 5 images"})
        </span>
        <ImageUploader
          existing={product?.images ?? []}
          max={5}
          locale={locale}
        />
      </div>

      {/* ── Video Uploader ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">
          {isAr ? "فيديو المنتج" : "Product Video"}
        </span>
        <VideoUploader
          existingUrl={product?.video_url}
          locale={locale}
        />
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_active" defaultChecked={product ? product.is_active : true} />
          {f.active}
        </label>
        {canFeature && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="is_featured" defaultChecked={product?.is_featured ?? false} />
            {f.featured}
          </label>
        )}
      </div>


      <div className="mt-6 flex gap-3 border-t border-brand-secondary/15 pt-4">
        <SaveButton pending={pending} locale={locale} label={dict.save} />
        <button
          type="button"
          onClick={onCancel}
          className="rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
        >
          {dict.cancel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-brand-text">{label}</span>
      {children}
    </label>
  );
}
