"use client";

import { useActionState, useEffect } from "react";
import Swal from "sweetalert2";
import { saveCoupon, type FormState } from "@/lib/catalog-actions";
import type { CouponRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

export function CouponForm({
  locale,
  dict,
  coupon,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  coupon?: CouponRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveCoupon,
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

  const formatDateForInput = (dateStr?: string | null) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      const pad = (num: number) => String(num).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return "";
    }
  };

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="locale" value={locale} />
      {coupon && <input type="hidden" name="id" value={coupon.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.couponCode}>
          <input
            name="code"
            required
            placeholder="e.g. SUMMER50"
            defaultValue={coupon?.code}
            className={`${field} uppercase`}
          />
        </Field>
        <Field label={f.discountType}>
          <select
            name="discount_type"
            required
            defaultValue={coupon?.discount_type ?? "percentage"}
            className={field}
          >
            <option value="percentage">{f.percentage}</option>
            <option value="fixed">{f.fixed}</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.discountValue}>
          <input
            name="discount_value"
            type="number"
            step="any"
            required
            defaultValue={coupon?.discount_value}
            className={field}
          />
        </Field>
        <Field label={f.maxUsages}>
          <input
            name="max_usages"
            type="number"
            placeholder="Unlimited"
            defaultValue={coupon?.max_usages ?? ""}
            className={field}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.expirationDate}>
          <input
            name="expiration_date"
            type="datetime-local"
            defaultValue={formatDateForInput(coupon?.expiration_date)}
            className={field}
          />
        </Field>
        <div className="flex items-center pt-8">
          <label className="flex items-center gap-2 text-sm font-medium text-brand-text cursor-pointer">
            <input
              type="checkbox"
              name="is_active"
              defaultChecked={coupon ? coupon.is_active : true}
            />
            {f.active}
          </label>
        </div>
      </div>

      <div className="flex gap-3 mt-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-sharp bg-brand-primary px-6 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60"
        >
          {dict.save}
        </button>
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
