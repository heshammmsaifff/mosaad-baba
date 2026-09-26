"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { saveHeroSlide, type HeroFormState } from "@/lib/hero-actions";
import type { HeroSlideRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";
import { Type } from "lucide-react";
import { SaveButton } from "@/components/dashboard/save-button";
import { compressFileInput } from "@/lib/compress-image";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

/** Must mirror HERO_TEXT_SIZES in lib/catalog.ts (server-only, so not imported here). */
const TEXT_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
type TextSize = (typeof TEXT_SIZES)[number];

/** Default rendered colours when staff leave the colour on "default". */
const DEFAULT_TITLE_COLOR = "#ffffff";
const DEFAULT_SUBTITLE_COLOR = "#d9d9d9";

/** Preview-only sizes; the storefront applies its own responsive chain. */
const PREVIEW_TITLE_PX: Record<TextSize, number> = { xs: 16, sm: 19, md: 22, lg: 26, xl: 30 };
const PREVIEW_SUBTITLE_PX: Record<TextSize, number> = { xs: 10, sm: 11, md: 12, lg: 14, xl: 16 };

function toTextSize(value: string | null | undefined): TextSize {
  return TEXT_SIZES.includes(value as TextSize) ? (value as TextSize) : "md";
}

export function HeroSlideForm({
  locale,
  dict,
  slide,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  slide?: HeroSlideRow;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<HeroFormState, FormData>(
    saveHeroSlide,
    {},
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(slide?.image_url ?? null);
  const [titleColor, setTitleColor] = useState<string | null>(slide?.title_color ?? null);
  const [titleSize, setTitleSize] = useState<TextSize>(toTextSize(slide?.title_size));
  const [subtitleColor, setSubtitleColor] = useState<string | null>(
    slide?.subtitle_color ?? null,
  );
  const [subtitleSize, setSubtitleSize] = useState<TextSize>(
    toTextSize(slide?.subtitle_size),
  );
  const h = (dict as any).heroFields ?? {};
  const isAr = locale === "ar";

  const sizeLabels: Record<TextSize, string> = {
    xs: h.sizeXs ?? (isAr ? "صغير جداً" : "Extra small"),
    sm: h.sizeSm ?? (isAr ? "صغير" : "Small"),
    md: h.sizeMd ?? (isAr ? "متوسط (افتراضي)" : "Medium (default)"),
    lg: h.sizeLg ?? (isAr ? "كبير" : "Large"),
    xl: h.sizeXl ?? (isAr ? "كبير جداً" : "Extra large"),
  };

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
  }, [state, dict.saved, onSaved]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // Downscale before submit — hero art was reaching Cloudinary at full camera
    // resolution and then being served to every visitor untouched.
    const file = await compressFileInput(e.target, 1920);
    if (file) setPreviewUrl(URL.createObjectURL(file));
  };

  const previewTitle =
    (isAr ? slide?.title_ar : slide?.title_en) ||
    slide?.title_ar ||
    slide?.title_en ||
    (isAr ? "عنوان الشريحة" : "Slide title");
  const previewSubtitle =
    (isAr ? slide?.subtitle_ar : slide?.subtitle_en) ||
    slide?.subtitle_ar ||
    slide?.subtitle_en ||
    (isAr
      ? "وصف مختصر يظهر تحت العنوان."
      : "A short description shown under the title.");

  return (
    <form action={formAction} className="flex flex-col gap-4 max-h-[80vh] overflow-y-auto px-1">
      <input type="hidden" name="locale" value={locale} />
      {slide && <input type="hidden" name="id" value={slide.id} />}

      {/* Image Upload & Cloudinary Preview */}
      <div className="flex flex-col gap-2 rounded-sharp border border-dashed border-brand-secondary/30 p-3 bg-brand-bg/50">
        <span className="text-sm font-semibold text-brand-text">
          {h.image ?? "صورة الشريحة (Cloudinary)"}
          {!slide && " *"}
        </span>
        {previewUrl && (
          <div className="relative aspect-[1600/892] w-full max-w-md overflow-hidden rounded-sharp border border-brand-secondary/20 shadow-sm bg-neutral-900">
            <Image
              src={previewUrl}
              alt=""
              fill
              sizes="(max-width: 600px) 100vw, 450px"
              className="object-cover"
            />
          </div>
        )}
        <input
          name="image"
          type="file"
          accept="image/*"
          onChange={(e) => void handleImageChange(e)}
          className="text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-sharp file:border-0 file:text-xs file:font-semibold file:bg-brand-primary file:text-white hover:file:bg-brand-secondary cursor-pointer"
        />
        <span className="text-xs text-brand-text/60">
          {h.imageHint ?? "ترفع الصورة مباشرة إلى Cloudinary بجودة عالية (الأبعاد المفضلة: 1600×892)"}
        </span>
      </div>

      {/* Title */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={h.titleAr ?? "العنوان الرئيسي (عربي)"}>
          <input
            name="title_ar"
            defaultValue={slide?.title_ar ?? ""}
            placeholder="مثال: مسعد بابا — لكل ركن في بيتك"
            className={field}
          />
        </Field>
        <Field label={h.titleEn ?? "العنوان الرئيسي (إنجليزي)"}>
          <input
            name="title_en"
            defaultValue={slide?.title_en ?? ""}
            placeholder="e.g. Mosaad Baba — For Every Home"
            className={field}
            dir="ltr"
          />
        </Field>
      </div>

      {/* Subtitle */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={h.subtitleAr ?? "الوصف / العنوان الفرعي (عربي)"}>
          <textarea
            name="subtitle_ar"
            rows={2}
            defaultValue={slide?.subtitle_ar ?? ""}
            className={field}
          />
        </Field>
        <Field label={h.subtitleEn ?? "الوصف / العنوان الفرعي (إنجليزي)"}>
          <textarea
            name="subtitle_en"
            rows={2}
            defaultValue={slide?.subtitle_en ?? ""}
            className={field}
            dir="ltr"
          />
        </Field>
      </div>

      {/* Badge & Kicker */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={h.badgeAr ?? "الشارة (عربي)"}>
          <input
            name="badge_ar"
            defaultValue={slide?.badge_ar ?? ""}
            placeholder="مثال: الأكثر طلباً، عروض حصرية"
            className={field}
          />
        </Field>
        <Field label={h.badgeEn ?? "الشارة (إنجليزي)"}>
          <input
            name="badge_en"
            defaultValue={slide?.badge_en ?? ""}
            placeholder="e.g. Best Seller, Exclusive Deals"
            className={field}
            dir="ltr"
          />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={h.kickerAr ?? "العنوان التمهيدي (عربي)"}>
          <input
            name="kicker_ar"
            defaultValue={slide?.kicker_ar ?? ""}
            placeholder="مثال: تشكيلة جديدة وعروض حصرية"
            className={field}
          />
        </Field>
        <Field label={h.kickerEn ?? "العنوان التمهيدي (إنجليزي)"}>
          <input
            name="kicker_en"
            defaultValue={slide?.kicker_en ?? ""}
            placeholder="e.g. New Collection & Exclusive Deals"
            className={field}
            dir="ltr"
          />
        </Field>
      </div>

      {/* CTA Button & Link */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={h.ctaTextAr ?? "نص الزر (عربي)"}>
          <input
            name="cta_text_ar"
            defaultValue={slide?.cta_text_ar ?? ""}
            placeholder="تسوّق الآن"
            className={field}
          />
        </Field>
        <Field label={h.ctaTextEn ?? "نص الزر (إنجليزي)"}>
          <input
            name="cta_text_en"
            defaultValue={slide?.cta_text_en ?? ""}
            placeholder="Shop Now"
            className={field}
            dir="ltr"
          />
        </Field>
        <Field label={h.ctaLink ?? "رابط الزر"}>
          <input
            name="cta_link"
            defaultValue={slide?.cta_link ?? "/shop"}
            placeholder="/shop"
            className={field}
            dir="ltr"
          />
        </Field>
      </div>

      {/* Text styling: font colour + font size (admin & employees) */}
      <div className="flex flex-col gap-3 rounded-sharp border border-brand-secondary/20 bg-brand-bg/40 p-3">
        <div>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-brand-text">
            <Type size={15} className="text-brand-primary" />
            {h.styleSection ?? (isAr ? "تنسيق النصوص" : "Text styling")}
          </span>
          <p className="mt-1 text-xs text-brand-text/60">
            {h.styleHint ??
              (isAr
                ? "تحكّم في لون وحجم خط العنوان والوصف لهذه الشريحة."
                : "Control this slide&apos;s title and description font colour and size.")}
          </p>
        </div>

        {/* Title styling */}
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField
            label={h.titleColor ?? (isAr ? "لون خط العنوان" : "Title font colour")}
            name="title_color"
            value={titleColor}
            fallback={DEFAULT_TITLE_COLOR}
            onChange={setTitleColor}
            defaultLabel={h.defaultColor ?? (isAr ? "اللون الافتراضي" : "Default colour")}
            resetLabel={h.useDefaultColor ?? (isAr ? "استخدام الافتراضي" : "Use default")}
          />
          <Field label={h.titleSize ?? (isAr ? "حجم خط العنوان" : "Title font size")}>
            <select
              name="title_size"
              value={titleSize}
              onChange={(e) => setTitleSize(toTextSize(e.target.value))}
              className={field}
            >
              {TEXT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {sizeLabels[size]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {/* Subtitle styling */}
        <div className="grid gap-3 sm:grid-cols-2">
          <ColorField
            label={h.subtitleColor ?? (isAr ? "لون خط الوصف" : "Description font colour")}
            name="subtitle_color"
            value={subtitleColor}
            fallback={DEFAULT_SUBTITLE_COLOR}
            onChange={setSubtitleColor}
            defaultLabel={h.defaultColor ?? (isAr ? "اللون الافتراضي" : "Default colour")}
            resetLabel={h.useDefaultColor ?? (isAr ? "استخدام الافتراضي" : "Use default")}
          />
          <Field label={h.subtitleSize ?? (isAr ? "حجم خط الوصف" : "Description font size")}>
            <select
              name="subtitle_size"
              value={subtitleSize}
              onChange={(e) => setSubtitleSize(toTextSize(e.target.value))}
              className={field}
            >
              {TEXT_SIZES.map((size) => (
                <option key={size} value={size}>
                  {sizeLabels[size]}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {/* Live preview over a dark backdrop, like the storefront hero */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-brand-text/80">
            {h.stylePreview ?? (isAr ? "معاينة" : "Preview")}
          </span>
          <div className="rounded-sharp bg-neutral-950 px-4 py-4">
            <p
              className="font-arabic font-bold leading-tight drop-shadow-md"
              style={{
                color: titleColor ?? DEFAULT_TITLE_COLOR,
                fontSize: PREVIEW_TITLE_PX[titleSize],
              }}
            >
              {previewTitle}
            </p>
            <p
              className="mt-1.5 font-medium drop-shadow"
              style={{
                color: subtitleColor ?? DEFAULT_SUBTITLE_COLOR,
                fontSize: PREVIEW_SUBTITLE_PX[subtitleSize],
              }}
            >
              {previewSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Sort Order & Active */}
      <div className="grid gap-3 sm:grid-cols-2 items-center pt-2">
        <Field label={h.sortOrder ?? "ترتيب الظهور"}>
          <input
            name="sort_order"
            type="number"
            defaultValue={slide?.sort_order ?? 0}
            className={field}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm font-medium text-brand-text cursor-pointer mt-4 sm:mt-6">
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={slide ? slide.is_active : true}
            className="h-4 w-4 rounded border-brand-secondary/30 text-brand-primary focus:ring-brand-primary"
          />
          <span>{h.active ?? "مفعّل (يظهر في السلايدر الرئيسي)"}</span>
        </label>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 pt-3 border-t border-brand-secondary/15 mt-2">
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

/**
 * Colour picker with an explicit "default" state — an empty submitted value
 * means "keep the theme colour", which `saveHeroSlide` stores as NULL.
 */
function ColorField({
  label,
  name,
  value,
  fallback,
  onChange,
  defaultLabel,
  resetLabel,
}: {
  label: string;
  name: string;
  value: string | null;
  fallback: string;
  onChange: (value: string | null) => void;
  defaultLabel: string;
  resetLabel: string;
}) {
  return (
    <Field label={label}>
      <input type="hidden" name={name} value={value ?? ""} />
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={value ?? fallback}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 shrink-0 cursor-pointer rounded-sharp border border-brand-secondary/25 bg-white p-1"
        />
        <span className="font-mono text-xs text-brand-text/70" dir="ltr">
          {value ?? defaultLabel}
        </span>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="ms-auto rounded-sharp border border-brand-secondary/25 px-2 py-1 text-[11px] font-medium text-brand-text/70 transition-colors hover:bg-brand-secondary/10"
          >
            {resetLabel}
          </button>
        )}
      </div>
    </Field>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-brand-text/80">{label}</span>
      {children}
    </label>
  );
}
