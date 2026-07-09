"use client";

import { Loader2 } from "lucide-react";

interface SaveButtonProps {
  pending: boolean;
  locale?: string;
  /** Custom label when idle */
  label?: string;
  /** Custom label when saving */
  savingLabel?: string;
}

/**
 * Unified save button for all Dashboard forms.
 * Shows a spinner + "Saving…" text while the server action is pending.
 */
export function SaveButton({
  pending,
  locale = "ar",
  label,
  savingLabel,
}: SaveButtonProps) {
  const isAr = locale === "ar";
  const idleText = label ?? (isAr ? "حفظ" : "Save");
  const busyText = savingLabel ?? (isAr ? "جاري الحفظ…" : "Saving…");

  return (
    <button
      type="submit"
      disabled={pending}
      className={`
        relative inline-flex items-center gap-2.5 rounded-sharp px-6 py-3 
        font-medium text-brand-bg transition-all duration-300
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2
        disabled:cursor-not-allowed
        ${
          pending
            ? "bg-brand-secondary animate-pulse"
            : "bg-brand-primary hover:bg-brand-secondary hover:shadow-md active:scale-[0.98]"
        }
      `}
    >
      {pending ? (
        <>
          <Loader2 size={16} className="animate-spin" />
          <span>{busyText}</span>
        </>
      ) : (
        <span>{idleText}</span>
      )}
    </button>
  );
}
