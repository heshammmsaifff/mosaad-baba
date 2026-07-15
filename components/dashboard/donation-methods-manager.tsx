"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Plus, Eye, EyeOff, Trash2, Wallet, Smartphone, Loader2 } from "lucide-react";
import { saveDonationMethod, deleteDonationMethod } from "@/lib/donation-actions";
import type { DonationMethod, DonationKind } from "@/lib/donation";
import type { Dictionary } from "@/i18n/dictionaries";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-sm text-brand-text outline-none focus:border-brand-primary";

export function DonationMethodsManager({
  locale,
  methods,
  dict,
}: {
  locale: string;
  methods: DonationMethod[];
  dict: Dictionary["dashboard"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = dict.donationsAdmin;

  const [kind, setKind] = useState<DonationKind>("wallet");
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");

  const toast = (icon: "success" | "error", title: string) =>
    Swal.fire({
      toast: true,
      position: "top",
      icon,
      title,
      showConfirmButton: false,
      timer: icon === "error" ? 3200 : 1600,
    });

  const add = () =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("locale", locale);
      fd.set("kind", kind);
      fd.set("label", label);
      fd.set("value", value);
      fd.set("sort_order", String(methods.length));
      const res = await saveDonationMethod(fd);
      if (res.ok) {
        setLabel("");
        setValue("");
        toast("success", dict.saved);
        router.refresh();
      } else {
        toast("error", res.error ?? dict.deleteDialog.error);
      }
    });

  const toggleVisibility = (m: DonationMethod) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("locale", locale);
      fd.set("id", m.id);
      fd.set("kind", m.kind);
      fd.set("label", m.label);
      fd.set("value", m.value);
      fd.set("sort_order", String(m.sort_order));
      fd.set("is_visible", m.is_visible ? "0" : "1");
      const res = await saveDonationMethod(fd);
      if (res.ok) router.refresh();
      else toast("error", dict.deleteDialog.error);
    });

  const remove = (m: DonationMethod) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("locale", locale);
      fd.set("id", m.id);
      const res = await deleteDonationMethod(fd);
      if (res.ok) {
        toast("success", dict.deleteDialog.deleted);
        router.refresh();
      } else {
        toast("error", dict.deleteDialog.error);
      }
    });

  return (
    <div className="flex flex-col gap-6">
      {/* Add new */}
      <div className="rounded-sharp border border-brand-secondary/20 bg-white p-5">
        <h3 className="mb-4 font-bold text-brand-text">{t.addNew}</h3>
        <div className="grid gap-3 sm:grid-cols-[140px_1fr_1fr_auto] sm:items-end">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-brand-text/70">{t.kind}</span>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as DonationKind)}
              className={field}
            >
              <option value="wallet">{t.wallet}</option>
              <option value="instapay">{t.instapay}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-brand-text/70">{t.label}</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={t.labelPlaceholder}
              className={field}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-brand-text/70">{t.value}</span>
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              dir="ltr"
              placeholder={kind === "wallet" ? t.walletPlaceholder : t.instapayPlaceholder}
              className={field}
            />
          </label>
          <button
            type="button"
            disabled={pending || !label.trim() || !value.trim()}
            onClick={add}
            className="inline-flex items-center justify-center gap-1.5 rounded-sharp bg-brand-primary px-5 py-2 text-sm font-semibold text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-50"
          >
            {pending ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {t.add}
          </button>
        </div>
      </div>

      {/* Existing */}
      {methods.length === 0 ? (
        <p className="text-brand-text/60">{t.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {methods.map((m) => (
            <li
              key={m.id}
              className={`flex items-center gap-3 rounded-sharp border bg-white p-4 ${
                m.is_visible ? "border-brand-secondary/20" : "border-dashed border-brand-secondary/30 opacity-75"
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                {m.kind === "wallet" ? <Wallet size={18} /> : <Smartphone size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-brand-text">{m.label}</p>
                <p className="truncate font-mono text-xs text-brand-text/60" dir="ltr">
                  {m.value}
                </p>
              </div>
              <span className="shrink-0 rounded-sharp bg-brand-secondary/10 px-2 py-0.5 text-[11px] font-semibold text-brand-secondary">
                {m.kind === "wallet" ? t.wallet : t.instapay}
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => toggleVisibility(m)}
                title={m.is_visible ? t.visible : t.hidden}
                className={`flex h-9 w-9 items-center justify-center rounded-sharp border transition-colors disabled:opacity-50 ${
                  m.is_visible
                    ? "border-brand-secondary/25 text-brand-secondary hover:text-brand-primary"
                    : "border-brand-secondary/25 text-brand-text/30 hover:text-brand-text/60"
                }`}
              >
                {m.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => remove(m)}
                title={dict.delete}
                className="flex h-9 w-9 items-center justify-center rounded-sharp border border-brand-secondary/25 text-brand-text/40 transition-colors hover:border-red-300 hover:text-red-500 disabled:opacity-50"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
