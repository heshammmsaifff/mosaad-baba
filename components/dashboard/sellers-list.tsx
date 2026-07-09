"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { BadgeCheck, Ban, RotateCcw, Phone } from "lucide-react";
import { setSellerStatus } from "@/lib/seller-actions";
import type { SellerProfileRow } from "@/lib/sellers";
import type { Dictionary } from "@/i18n/dictionaries";

export function SellersList({
  locale,
  sellers,
  dict,
}: {
  locale: string;
  sellers: SellerProfileRow[];
  dict: Dictionary["dashboard"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = dict.sellersAdmin;
  const isAr = locale === "ar";

  const update = (id: string, status: "approved" | "rejected" | "pending") =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", id);
      fd.set("locale", locale);
      fd.set("status", status);
      const res = await setSellerStatus(fd);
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

  const statusBadge = (status: SellerProfileRow["seller_status"]) => {
    const styles: Record<string, string> = {
      pending: "bg-brand-alert/20 text-brand-text/70",
      approved: "bg-green-500/10 text-green-700",
      rejected: "bg-red-500/10 text-red-700",
    };
    const labels: Record<string, string> = {
      pending: t.pending,
      approved: t.approved,
      rejected: t.rejected,
    };
    return (
      <span className={`rounded-sharp px-2.5 py-1 text-xs font-bold ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="overflow-x-auto rounded-sharp border border-brand-secondary/15 bg-white shadow-sm">
      <table className="w-full text-sm" dir={isAr ? "rtl" : "ltr"}>
        <thead>
          <tr className="border-b border-brand-secondary/15 bg-brand-secondary/5 text-xs uppercase tracking-widest text-brand-text/70">
            <th className="px-5 py-4 text-start font-bold">{t.seller}</th>
            <th className="px-5 py-4 text-start font-bold">{t.contact}</th>
            <th className="px-5 py-4 text-start font-bold">{t.products}</th>
            <th className="px-5 py-4 text-start font-bold">{t.status}</th>
            <th className="px-5 py-4 text-center font-bold">{t.actions}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-secondary/10">
          {sellers.map((s) => (
            <tr key={s.id} className="transition-colors hover:bg-brand-secondary/5">
              <td className="px-5 py-4">
                <span className="font-medium text-brand-text">{s.full_name ?? "—"}</span>
                <span className="mt-0.5 block font-mono text-[11px] text-brand-text/40">
                  {new Date(s.created_at).toLocaleDateString(
                    isAr ? "ar-EG" : "en-GB",
                    { year: "numeric", month: "short", day: "numeric" },
                  )}
                </span>
              </td>
              <td className="px-5 py-4 text-xs text-brand-text/70">
                {s.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone size={11} className="text-brand-primary" />
                    <a href={`tel:${s.phone}`} className="font-mono hover:underline">
                      {s.phone}
                    </a>
                  </span>
                )}
                {s.city && <span className="mt-0.5 block">{s.city}</span>}
              </td>
              <td className="px-5 py-4 font-mono text-brand-text">{s.product_count}</td>
              <td className="px-5 py-4">{statusBadge(s.seller_status)}</td>
              <td className="px-5 py-4">
                <div className="flex items-center justify-center gap-2">
                  {s.seller_status !== "approved" && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => update(s.id, "approved")}
                      className="inline-flex items-center gap-1.5 rounded-sharp bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                    >
                      <BadgeCheck size={14} />
                      {t.approve}
                    </button>
                  )}
                  {s.seller_status !== "rejected" && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => update(s.id, "rejected")}
                      className="inline-flex items-center gap-1.5 rounded-sharp border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <Ban size={14} />
                      {t.reject}
                    </button>
                  )}
                  {s.seller_status !== "pending" && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => update(s.id, "pending")}
                      title={t.setPending}
                      className="p-1.5 text-brand-text/40 transition-colors hover:text-brand-text disabled:opacity-50"
                    >
                      <RotateCcw size={15} />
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
