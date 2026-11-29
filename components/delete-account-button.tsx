"use client";

import { useState } from "react";
import Swal from "sweetalert2";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { deleteMyAccount } from "@/lib/account-actions";

/** "Delete my account" with a typed confirmation, since it can't be undone. */
export function DeleteAccountButton({ locale }: { locale: string }) {
  const [busy, setBusy] = useState(false);
  const isAr = locale === "ar";
  const word = isAr ? "حذف" : "DELETE";

  const onClick = async () => {
    const { isConfirmed } = await Swal.fire({
      icon: "warning",
      title: isAr ? "حذف الحساب نهائياً؟" : "Delete your account permanently?",
      html: isAr
        ? `هيتم حذف حسابك وبياناتك الشخصية ومش هتقدر ترجعه. طلباتك السابقة بتفضل محفوظة عندنا من غير ربط بحسابك.<br/><br/>اكتب <b>${word}</b> للتأكيد.`
        : `Your account and personal details will be removed and can't be recovered. Past orders stay on record, no longer linked to you.<br/><br/>Type <b>${word}</b> to confirm.`,
      input: "text",
      inputPlaceholder: word,
      showCancelButton: true,
      confirmButtonText: isAr ? "حذف الحساب" : "Delete account",
      cancelButtonText: isAr ? "إلغاء" : "Cancel",
      confirmButtonColor: "#dc2626",
      customClass: { popup: "rounded-sharp" },
      preConfirm: (value: string) => {
        if ((value ?? "").trim() !== word) {
          Swal.showValidationMessage(isAr ? `اكتب «${word}» بالظبط` : `Type "${word}" exactly`);
          return false;
        }
        return true;
      },
    });
    if (!isConfirmed) return;

    setBusy(true);
    const res = await deleteMyAccount(locale);
    if (!res.ok) {
      setBusy(false);
      await Swal.fire({
        icon: "error",
        title: res.error,
        confirmButtonColor: "#c85a32",
        customClass: { popup: "rounded-sharp" },
      });
      return;
    }
    // The user no longer exists; drop the local session too.
    await createClient().auth.signOut().catch(() => {});
    window.location.href = `/${locale}`;
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="inline-flex w-full items-center justify-center gap-2 rounded-sharp px-3 py-2 text-xs font-medium text-red-600/80 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
    >
      <Trash2 size={14} />
      {isAr ? "حذف حسابي" : "Delete my account"}
    </button>
  );
}
