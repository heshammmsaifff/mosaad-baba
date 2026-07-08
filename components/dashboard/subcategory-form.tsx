"use client";

import { useActionState, useEffect } from "react";
import Swal from "sweetalert2";
import { saveSubCategory, type FormState } from "@/lib/catalog-actions";
import type { SubCategoryRow, CategoryRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

export function SubCategoryForm({
  locale,
  dict,
  categories,
  subcategory,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  categories: CategoryRow[];
  subcategory?: SubCategoryRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveSubCategory,
    {},
  );
  const f = dict.fields;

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

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      {subcategory && <input type="hidden" name="id" value={subcategory.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.nameAr}>
          <input name="name_ar" required defaultValue={subcategory?.name_ar} className={field} />
        </Field>
        <Field label={f.nameEn}>
          <input name="name_en" required defaultValue={subcategory?.name_en} className={field} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.slug}>
          <input name="slug" required defaultValue={subcategory?.slug} className={field} dir="ltr" />
        </Field>
        <Field label={f.category}>
          <select name="category_id" required defaultValue={subcategory?.category_id ?? ""} className={field}>
            <option value="" disabled>-- {f.none} --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === "ar" ? c.name_ar : c.name_en}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex gap-3 mt-4">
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
