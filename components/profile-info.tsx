"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Modal } from "@/components/dashboard/modal";
import {
  ProfileForm,
  type ProfileFormDict,
  type ProfileValues,
} from "@/components/profile-form";

export function ProfileInfo({
  userId,
  dict,
  initial,
  editLabel,
  cancelLabel,
}: {
  userId: string;
  dict: ProfileFormDict;
  initial: ProfileValues;
  editLabel: string;
  cancelLabel: string;
}) {
  const [values, setValues] = useState(initial);
  const [open, setOpen] = useState(false);

  const rows = [
    { label: dict.fullName, value: values.fullName, ltr: false },
    { label: dict.phone, value: values.phone, ltr: true },
    { label: dict.city, value: values.city, ltr: false },
  ];

  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col divide-y divide-brand-secondary/10">
        {rows.map((r) => (
          <div
            key={r.label}
            className="flex items-center justify-between gap-4 py-2.5 text-sm"
          >
            <dt className="text-brand-text/50">{r.label}</dt>
            <dd
              className="font-medium text-brand-text"
              dir={r.ltr ? "ltr" : undefined}
            >
              {r.value || "—"}
            </dd>
          </div>
        ))}
      </dl>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 self-start rounded-sharp border border-brand-secondary px-5 py-2.5 text-sm font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
      >
        <Pencil size={16} />
        {editLabel}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={dict.title}>
        <ProfileForm
          userId={userId}
          dict={dict}
          initial={values}
          onSaved={(v) => {
            setValues(v);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
          cancelLabel={cancelLabel}
        />
      </Modal>
    </div>
  );
}
