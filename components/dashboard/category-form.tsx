"use client";

import Image from "next/image";
import { useActionState, useEffect } from "react";
import Swal from "sweetalert2";
import { saveCategory, type FormState } from "@/lib/catalog-actions";
import type { CategoryRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";
import { SaveButton } from "@/components/dashboard/save-button";
import { compressFileInput } from "@/lib/compress-image";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

export function CategoryForm({
  locale,
  dict,
  category,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  category?: CategoryRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveCategory,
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
      {category && <input type="hidden" name="id" value={category.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.nameAr}>
          <input name="name_ar" required defaultValue={category?.name_ar} className={field} />
        </Field>
        <Field label={f.nameEn}>
          <input name="name_en" required defaultValue={category?.name_en} className={field} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.slug}>
          <input name="slug" required defaultValue={category?.slug} className={field} dir="ltr" />
        </Field>
        <Field label={f.sortOrder}>
          <input name="sort_order" type="number" defaultValue={category?.sort_order ?? 0} className={field} />
        </Field>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">{f.image}</span>
        {category?.image_url && (
          <div className="relative h-24 w-24 overflow-hidden rounded-sharp border border-brand-secondary/20">
            <Image src={category.image_url} alt="" fill sizes="96px" className="object-cover" />
          </div>
        )}
        <input
          name="image"
          type="file"
          accept="image/*"
          // Category art only ever renders as a small circular icon.
          onChange={(e) => void compressFileInput(e.target, 800)}
          className="text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_active" defaultChecked={category ? category.is_active : true} />
          {f.active}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="show_on_home" defaultChecked={category?.show_on_home ?? false} />
          {f.showOnHome}
        </label>
      </div>

      <div className="flex gap-3">
        <SaveButton pending={pending} locale={locale} label={dict.save} />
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
