"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { Trash2 } from "lucide-react";
import { saveProduct, type FormState } from "@/lib/catalog-actions";
import type { CategoryRow, ProductRow, SubCategoryRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";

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

  const [selectedCategory, setSelectedCategory] = useState(product?.category_id ?? "");
  const [keptImages, setKeptImages] = useState<
    { url: string; alt_ar?: string; alt_en?: string }[]
  >(product?.images ?? []);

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

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">
          {f.image}{" "}
          <span className="text-xs text-brand-text/50">
            ({locale === "ar" ? "حتى ٥ صور" : "up to 5 images"})
          </span>
        </span>
        <input type="hidden" name="kept_images" value={JSON.stringify(keptImages)} />
        {keptImages.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {keptImages.map((im, i) => (
              <div
                key={i}
                className="relative h-20 w-20 overflow-hidden rounded-sharp border border-brand-secondary/20"
              >
                <Image src={im.url} alt="" fill sizes="80px" className="object-cover" />
                <button
                  type="button"
                  onClick={() =>
                    setKeptImages((prev) => prev.filter((_, idx) => idx !== i))
                  }
                  aria-label="remove image"
                  className="absolute end-0 top-0 bg-brand-text/70 p-0.5 text-brand-bg hover:bg-red-500"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
        {keptImages.length < 5 && (
          <input
            name="newImages"
            type="file"
            accept="image/*"
            multiple
            className="text-sm"
            onChange={(e) => {
              const room = 5 - keptImages.length;
              if (e.target.files && e.target.files.length > room) {
                Swal.fire({
                  toast: true,
                  position: "top",
                  icon: "warning",
                  title: locale === "ar" ? "الحد الأقصى ٥ صور" : "Max 5 images",
                  showConfirmButton: false,
                  timer: 2500,
                });
                e.target.value = "";
              }
            }}
          />
        )}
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
        <button type="submit" disabled={pending} className="rounded-sharp bg-brand-primary px-6 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60">
          {dict.save}
        </button>
        <button type="button" onClick={onCancel} className="rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg">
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
