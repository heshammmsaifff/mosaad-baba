"use client";

import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { saveHeroSlide, type HeroFormState } from "@/lib/hero-actions";
import type { HeroSlideRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";
import { SaveButton } from "@/components/dashboard/save-button";

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-brand-text outline-none focus:border-brand-primary";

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
  const h = (dict as any).heroFields ?? {};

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

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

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
          onChange={handleImageChange}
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
            placeholder="مثال: أدوات وأجهزة منزلية"
            className={field}
          />
        </Field>
        <Field label={h.kickerEn ?? "العنوان التمهيدي (إنجليزي)"}>
          <input
            name="kicker_en"
            defaultValue={slide?.kicker_en ?? ""}
            placeholder="e.g. Smart Kitchen Appliances"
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-brand-text/80">{label}</span>
      {children}
    </label>
  );
}
