"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { Eye, EyeOff, Save, Trash2, Loader2 } from "lucide-react";
import { saveSocialLink, deleteSocialLink } from "@/lib/social-actions";
import { SocialIcon, PLATFORM_LABELS } from "@/components/social/social-icon";
import {
  SOCIAL_PLATFORMS,
  isPhoneLike,
  isEmailLike,
  type SocialLink,
  type SocialPlatform,
} from "@/lib/social-types";
import type { Dictionary } from "@/i18n/dictionaries";

type RowState = { value: string; visible: boolean };

export function SocialLinksManager({
  locale,
  links,
  dict,
}: {
  locale: string;
  links: SocialLink[];
  dict: Dictionary["dashboard"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const t = dict.social as Record<string, string>;

  const byPlatform = new Map(links.map((l) => [l.platform, l]));
  const [rows, setRows] = useState<Record<SocialPlatform, RowState>>(() =>
    Object.fromEntries(
      SOCIAL_PLATFORMS.map((p) => [
        p,
        {
          value: byPlatform.get(p)?.value ?? "",
          visible: byPlatform.get(p)?.is_visible ?? true,
        },
      ]),
    ) as Record<SocialPlatform, RowState>,
  );

  const toast = (icon: "success" | "error", title: string) =>
    Swal.fire({
      toast: true,
      position: "top",
      icon,
      title,
      showConfirmButton: false,
      timer: icon === "error" ? 3500 : 1800,
    });

  const save = (platform: SocialPlatform) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("locale", locale);
      fd.set("platform", platform);
      fd.set("value", rows[platform].value);
      fd.set("is_visible", rows[platform].visible ? "1" : "0");
      fd.set("sort_order", String(SOCIAL_PLATFORMS.indexOf(platform)));
      const res = await saveSocialLink(fd);
      if (res.ok) {
        toast("success", dict.saved);
        router.refresh();
      } else {
        toast("error", res.error ?? dict.deleteDialog.error);
      }
    });

  const remove = (platform: SocialPlatform) =>
    startTransition(async () => {
      const fd = new FormData();
      fd.set("locale", locale);
      fd.set("platform", platform);
      const res = await deleteSocialLink(fd);
      if (res.ok) {
        setRows((prev) => ({
          ...prev,
          [platform]: { value: "", visible: true },
        }));
        toast("success", dict.deleteDialog.deleted);
        router.refresh();
      } else {
        toast("error", dict.deleteDialog.error);
      }
    });

  return (
    <div className="flex flex-col gap-3">
      {SOCIAL_PLATFORMS.map((platform) => {
        const existing = byPlatform.get(platform);
        const row = rows[platform];
        return (
          <div
            key={platform}
            className={`flex flex-col gap-3 rounded-sharp border bg-white p-4 sm:flex-row sm:items-center ${
              existing
                ? existing.is_visible
                  ? "border-brand-secondary/20"
                  : "border-dashed border-brand-secondary/30 opacity-80"
                : "border-dashed border-brand-secondary/20"
            }`}
          >
            <div className="flex w-40 shrink-0 items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                <SocialIcon platform={platform} size={19} />
              </span>
              <div>
                <span className="block text-sm font-bold text-brand-text">
                  {PLATFORM_LABELS[platform]}
                </span>
                {existing && !existing.is_visible && (
                  <span className="text-[11px] text-brand-text/50">{t.hidden}</span>
                )}
              </div>
            </div>

            <input
              type={isPhoneLike(platform) ? "tel" : isEmailLike(platform) ? "email" : "url"}
              dir="ltr"
              value={row.value}
              onChange={(e) =>
                setRows((prev) => ({
                  ...prev,
                  [platform]: { ...prev[platform], value: e.target.value },
                }))
              }
              placeholder={
                isPhoneLike(platform)
                  ? t.phonePlaceholder || "01092141964"
                  : isEmailLike(platform)
                    ? t.emailPlaceholder || "info@mosaad-baba.com"
                    : t.urlPlaceholder || "https://..."
              }
              className="min-w-0 flex-1 rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 font-mono text-xs text-brand-text outline-none focus:border-brand-primary"
            />

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setRows((prev) => ({
                    ...prev,
                    [platform]: { ...prev[platform], visible: !prev[platform].visible },
                  }))
                }
                title={row.visible ? t.visible : t.hidden}
                className={`flex h-9 w-9 items-center justify-center rounded-sharp border transition-colors ${
                  row.visible
                    ? "border-brand-secondary/25 text-brand-secondary hover:text-brand-primary"
                    : "border-brand-secondary/25 text-brand-text/30 hover:text-brand-text/60"
                }`}
              >
                {row.visible ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
              <button
                type="button"
                disabled={pending || !row.value.trim()}
                onClick={() => save(platform)}
                className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-secondary px-4 py-2 text-xs font-semibold text-brand-bg transition-all hover:bg-brand-primary disabled:opacity-50"
              >
                {pending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {pending
                  ? (locale === "ar" ? "جاري الحفظ…" : "Saving…")
                  : dict.save}
              </button>
              {existing && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(platform)}
                  title={dict.delete}
                  className="flex h-9 w-9 items-center justify-center rounded-sharp border border-brand-secondary/25 text-brand-text/40 transition-colors hover:border-red-300 hover:text-red-500 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
