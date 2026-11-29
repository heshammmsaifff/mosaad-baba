import { SafeImage } from "@/components/safe-image";
import { getAllHeroSlides } from "@/lib/catalog";
import { deleteHeroSlide } from "@/lib/hero-actions";
import { requireStaffPage } from "@/lib/auth";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { HeroSlideModal } from "@/components/dashboard/hero-slide-modal";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { Sparkles, ArrowRight, ArrowLeft } from "lucide-react";
import { toMarket } from "@/lib/market";

export default async function ManageHeroPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  // Both admin and employees are permitted to access this page
  await requireStaffPage(locale);
  const dict = await getDictionary(locale, market);
  const slides = await getAllHeroSlides(market);
  const isAr = locale === "ar";
  const h = (dict.dashboard as any).heroFields ?? {};

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-2 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-arabic text-3xl font-bold text-brand-text flex items-center gap-2">
            <Sparkles className="text-brand-primary" size={26} />
            {(dict.dashboard as any).manageHero ?? "صور الواجهة (الهيرو)"}
          </h1>
          <p className="mt-1 text-sm text-brand-text/60">
            {h.pageNote ?? "تحكم في صور وسلايدات واجهة المتجر الرئيسية. تُحفظ الصور وتُرفع مباشرة على Cloudinary."}
          </p>
        </div>
        <HeroSlideModal locale={locale} dict={dict.dashboard} />
      </div>

      {slides.length === 0 ? (
        <div className="mt-8 rounded-sharp border border-dashed border-brand-secondary/25 p-8 text-center bg-white">
          <p className="text-brand-text/70 mb-3">
            {(dict.dashboard as any).noHeroSlides ?? "لا توجد شرائح في الواجهة بعد."}
          </p>
          <p className="text-xs text-brand-text/50">
            {isAr
              ? "تظهر واجهة الهيرو في المتجر حالياً بخلفية سوداء أنيقة حتى تقوم بإضافة شرائح بصور مخصصة."
              : "The store hero currently displays an elegant black background until you add custom slides with images."}
          </p>
        </div>
      ) : (
        <ul className="mt-8 flex flex-col gap-4">
          {slides.map((s) => {
            const title = (isAr ? s.title_ar : s.title_en) || "—";
            const subtitle = (isAr ? s.subtitle_ar : s.subtitle_en) || "";
            const kicker = (isAr ? s.kicker_ar : s.kicker_en) || "";
            const badge = (isAr ? s.badge_ar : s.badge_en) || "";
            const hasValidImage = Boolean(
              s.image_url && !s.image_url.startsWith("/hero") && s.image_url.trim() !== "",
            );

            return (
              <li
                key={s.id}
                className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-sharp border border-brand-secondary/15 bg-white p-4 shadow-sm hover:border-brand-primary/30 transition-colors"
              >
                {/* Cloudinary Image Preview / Black Background */}
                <div className="relative aspect-[1600/892] w-full sm:w-44 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15 bg-neutral-950 flex items-center justify-center">
                  {hasValidImage ? (
                    <SafeImage
              cldWidth={400}
                      src={s.image_url}
                      alt={title}
                      fill
                      sizes="(max-width: 640px) 100vw, 176px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="text-[11px] font-medium text-white/50 text-center px-2">
                      {isAr ? "خلفية سوداء (بدون صورة)" : "Black Background (No Image)"}
                    </span>
                  )}
                  {badge && (
                    <span className="absolute top-1.5 start-1.5 rounded-sharp bg-brand-primary/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {badge}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {kicker && (
                      <span className="text-[11px] font-medium text-brand-primary uppercase">
                        {kicker}
                      </span>
                    )}
                    <span className="text-xs text-brand-text/40 font-mono">
                      #{s.sort_order}
                    </span>
                  </div>
                  <h3 className="truncate font-semibold text-brand-text text-base">
                    {title}
                  </h3>
                  {subtitle && (
                    <p className="line-clamp-1 text-xs text-brand-text/60 mt-0.5">
                      {subtitle}
                    </p>
                  )}
                  {s.cta_link && (
                    <div className="flex items-center gap-1 mt-1 text-[11px] text-brand-secondary font-mono" dir="ltr">
                      <span>{s.cta_link}</span>
                    </div>
                  )}
                </div>

                {/* Status & Actions */}
                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <span
                    className={`rounded-sharp px-2.5 py-1 text-xs font-semibold ${
                      s.is_active
                        ? "bg-green-500/10 text-green-700"
                        : "bg-brand-text/10 text-brand-text/50"
                    }`}
                  >
                    {s.is_active
                      ? (h.activeBadge ?? "مفعّل")
                      : (h.hiddenBadge ?? "مخفي")}
                  </span>

                  <HeroSlideModal locale={locale} dict={dict.dashboard} slide={s} />

                  <DeleteButton
                    id={s.id}
                    locale={locale}
                    kind="generic"
                    action={deleteHeroSlide}
                    dict={dict.dashboard.deleteDialog}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
