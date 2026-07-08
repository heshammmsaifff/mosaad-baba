"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { BadgeCheck, EyeOff, Star, StarOff, Eye } from "lucide-react";
import {
  setReviewApproval,
  setReviewFeatured,
  deleteReview,
} from "@/lib/review-actions";
import { DeleteButton } from "./delete-button";
import { StarRating } from "@/components/star-rating";
import type { ReviewModerationRow } from "@/lib/reviews";
import type { Dictionary } from "@/i18n/dictionaries";

export function ReviewsList({
  locale,
  reviews,
  dict,
}: {
  locale: string;
  reviews: ReviewModerationRow[];
  dict: Dictionary["dashboard"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = dict.reviewsModeration;
  const isAr = locale === "ar";

  const run = (fn: () => Promise<{ ok: boolean }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) router.refresh();
      else
        Swal.fire({
          toast: true,
          position: "top",
          icon: "error",
          title: dict.deleteDialog.error,
          showConfirmButton: false,
          timer: 3000,
        });
    });

  const toggleApproval = (r: ReviewModerationRow) => {
    const fd = new FormData();
    fd.set("id", r.id);
    fd.set("locale", locale);
    fd.set("approve", r.is_approved ? "0" : "1");
    run(() => setReviewApproval(fd));
  };

  const toggleFeatured = (r: ReviewModerationRow) => {
    const fd = new FormData();
    fd.set("id", r.id);
    fd.set("locale", locale);
    fd.set("feature", r.is_featured ? "0" : "1");
    run(() => setReviewFeatured(fd));
  };

  const showBody = (r: ReviewModerationRow) => {
    Swal.fire({
      title: r.author_name,
      html: `<div dir="${isAr ? "rtl" : "ltr"}" class="text-start text-sm whitespace-pre-wrap">${
        r.body ? r.body.replace(/</g, "&lt;") : "—"
      }</div>`,
      confirmButtonText: isAr ? "إغلاق" : "Close",
      confirmButtonColor: "#c85a32",
      customClass: { popup: "rounded-sharp" },
    });
  };

  return (
    <div className="overflow-x-auto rounded-sharp border border-brand-secondary/15 bg-white shadow-sm">
      <table className="w-full text-sm" dir={isAr ? "rtl" : "ltr"}>
        <thead>
          <tr className="border-b border-brand-secondary/15 bg-brand-secondary/5 text-xs uppercase tracking-widest text-brand-text/70">
            <th className="px-5 py-4 text-start font-bold">{t.author}</th>
            <th className="px-5 py-4 text-start font-bold">{t.product}</th>
            <th className="px-5 py-4 text-start font-bold">{t.rating}</th>
            <th className="px-5 py-4 text-start font-bold">{t.status}</th>
            <th className="px-5 py-4 text-center font-bold">{t.actions}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-brand-secondary/10">
          {reviews.map((r) => (
            <tr key={r.id} className="transition-colors hover:bg-brand-secondary/5">
              <td className="px-5 py-4">
                <span className="font-medium text-brand-text">{r.author_name}</span>
                <span className="mt-0.5 block font-mono text-[11px] text-brand-text/40">
                  {new Date(r.created_at).toLocaleDateString(
                    isAr ? "ar-EG" : "en-GB",
                    { year: "numeric", month: "short", day: "numeric" },
                  )}
                </span>
              </td>
              <td className="max-w-[180px] truncate px-5 py-4 text-brand-text/75">
                {(isAr ? r.product_name_ar : r.product_name_en) ?? "—"}
              </td>
              <td className="px-5 py-4">
                <StarRating value={r.rating} size={13} />
              </td>
              <td className="px-5 py-4">
                <div className="flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-sharp px-2 py-0.5 text-[11px] font-bold ${
                      r.is_approved
                        ? "bg-green-500/10 text-green-700"
                        : "bg-brand-alert/20 text-brand-text/70"
                    }`}
                  >
                    {r.is_approved ? t.approved : t.pending}
                  </span>
                  {r.is_featured && (
                    <span className="rounded-sharp bg-brand-primary/10 px-2 py-0.5 text-[11px] font-bold text-brand-primary">
                      {t.featured}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-5 py-4">
                <div className="flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => showBody(r)}
                    title={t.view}
                    className="p-1 text-brand-secondary transition-colors hover:text-brand-primary"
                  >
                    <Eye size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleApproval(r)}
                    disabled={pending}
                    title={r.is_approved ? t.unapprove : t.approve}
                    className={`p-1 transition-colors disabled:opacity-50 ${
                      r.is_approved
                        ? "text-brand-text/40 hover:text-brand-text"
                        : "text-green-600 hover:text-green-700"
                    }`}
                  >
                    {r.is_approved ? <EyeOff size={17} /> : <BadgeCheck size={17} />}
                  </button>
                  {r.is_approved && (
                    <button
                      type="button"
                      onClick={() => toggleFeatured(r)}
                      disabled={pending}
                      title={r.is_featured ? t.unfeature : t.feature}
                      className={`p-1 transition-colors disabled:opacity-50 ${
                        r.is_featured
                          ? "text-brand-primary hover:text-brand-text/50"
                          : "text-brand-text/40 hover:text-brand-primary"
                      }`}
                    >
                      {r.is_featured ? <StarOff size={17} /> : <Star size={17} />}
                    </button>
                  )}
                  <DeleteButton
                    id={r.id}
                    locale={locale}
                    kind="generic"
                    action={deleteReview}
                    dict={dict.deleteDialog}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
