"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { ShieldCheck, ShieldOff, Phone } from "lucide-react";
import { setUserRole } from "@/lib/account-actions";
import type { AccountRow } from "@/lib/sellers";
import type { Dictionary } from "@/i18n/dictionaries";

export function AccountsList({
  locale,
  accounts,
  dict,
}: {
  locale: string;
  accounts: AccountRow[];
  dict: Dictionary["dashboard"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = dict.accountsAdmin;
  const isAr = locale === "ar";

  const toggle = (id: string, role: "user" | "employee") =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", id);
      fd.set("locale", locale);
      fd.set("role", role);
      const res = await setUserRole(fd);
      if (res.ok) {
        router.refresh();
        Swal.fire({
          toast: true,
          position: "top",
          icon: "success",
          title: dict.saved,
          showConfirmButton: false,
          timer: 1800,
        });
      } else {
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: dict.deleteDialog.error,
          showConfirmButton: false,
          timer: 3000,
        });
      }
    });

  return (
    <div className="overflow-x-auto rounded-sharp border border-brand-secondary/15 bg-white shadow-sm">
      <table className="w-full text-sm" dir={isAr ? "rtl" : "ltr"}>
        <thead>
          <tr className="border-b border-brand-secondary/15 bg-brand-secondary/5 text-xs uppercase tracking-widest text-brand-text/70">
            <th className="px-5 py-4 text-start font-bold">{t.name}</th>
            <th className="px-5 py-4 text-start font-bold">{t.contact}</th>
            <th className="px-5 py-4 text-start font-bold">{t.role}</th>
            <th className="px-5 py-4 text-center font-bold">{t.actions}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-secondary/10">
          {accounts.map((a) => (
            <tr key={a.id} className="transition-colors hover:bg-brand-secondary/5">
              <td className="px-5 py-4">
                <span className="font-medium text-brand-text">
                  {a.full_name ?? "—"}
                </span>
                {a.email && (
                  <span className="mt-0.5 block font-mono text-[11px] text-brand-text/50">
                    {a.email}
                  </span>
                )}
                <span className="mt-0.5 block font-mono text-[11px] text-brand-text/40">
                  {new Date(a.created_at).toLocaleDateString(
                    isAr ? "ar-EG" : "en-GB",
                    { year: "numeric", month: "short", day: "numeric" },
                  )}
                </span>
              </td>
              <td className="px-5 py-4 text-xs text-brand-text/70">
                {a.phone ? (
                  <span className="flex items-center gap-1.5">
                    <Phone size={11} className="text-brand-primary" />
                    <a href={`tel:${a.phone}`} className="font-mono hover:underline">
                      {a.phone}
                    </a>
                  </span>
                ) : (
                  <span className="text-brand-text/30">—</span>
                )}
              </td>
              <td className="px-5 py-4">
                <span
                  className={`rounded-sharp px-2.5 py-1 text-xs font-bold ${
                    a.role === "employee"
                      ? "bg-brand-primary/10 text-brand-primary"
                      : "bg-brand-secondary/10 text-brand-secondary"
                  }`}
                >
                  {a.role === "employee" ? t.employee : t.user}
                </span>
              </td>
              <td className="px-5 py-4">
                <div className="flex items-center justify-center">
                  {a.role === "user" ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => toggle(a.id, "employee")}
                      className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-primary/80 disabled:opacity-50"
                    >
                      <ShieldCheck size={14} />
                      {t.promote}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => toggle(a.id, "user")}
                      className="inline-flex items-center gap-1.5 rounded-sharp border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <ShieldOff size={14} />
                      {t.demote}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
