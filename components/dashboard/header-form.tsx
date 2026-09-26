"use client";

import Image from "next/image";
import { useActionState, useEffect } from "react";
import Swal from "sweetalert2";
import { saveHeader, type FormState } from "@/lib/catalog-actions";
import type { HeaderRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";
import { SaveButton } from "@/components/dashboard/save-button";
import { compressFileInput } from "@/lib/compress-image";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

export function HeaderForm({
  locale,
  dict,
  header,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  header?: HeaderRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveHeader,
    {},
  );
  const h = dict.headerFields;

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
      {header && <input type="hidden" name="id" value={header.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={h.titleAr}>
          <input name="title_ar" defaultValue={header?.title_ar ?? ""} className={field} />
        </Field>
        <Field label={h.titleEn}>
          <input name="title_en" defaultValue={header?.title_en ?? ""} className={field} dir="ltr" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={h.subtitleAr}>
          <input name="subtitle_ar" defaultValue={header?.subtitle_ar ?? ""} className={field} />
        </Field>
        <Field label={h.subtitleEn}>
          <input name="subtitle_en" defaultValue={header?.subtitle_en ?? ""} className={field} dir="ltr" />
        </Field>
      </div>

      <Field label={h.link}>
        <input
          name="link"
          defaultValue={header?.link ?? ""}
          placeholder={h.linkPlaceholder}
          className={field}
          dir="ltr"
        />
      </Field>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">
          {h.image}
          {!header && " *"}
        </span>
        {header?.image_url && (
          <div className="relative h-24 w-40 overflow-hidden rounded-sharp border border-brand-secondary/20">
            <Image src={header.image_url} alt="" fill sizes="160px" className="object-cover" />
          </div>
        )}
        <input
          name="image"
          type="file"
          accept="image/*"
          onChange={(e) => void compressFileInput(e.target, 1920)}
          className="text-sm"
        />
        <span className="text-xs text-brand-text/50">{h.imageHint}</span>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" defaultChecked={header ? header.is_active : true} />
        {h.active}
      </label>

      <div className="flex gap-3">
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
