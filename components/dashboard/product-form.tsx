"use client";

import { useCurrency } from "@/components/market/market-provider";
import { useActionState, useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { AlertCircle, Clock, Sparkles } from "lucide-react";
import { saveProduct, type FormState } from "@/lib/catalog-actions";
import { calcCommission } from "@/lib/commission";
import type { CategoryRow, ProductRow, SubCategoryRow } from "@/lib/catalog";
import type { Dictionary } from "@/i18n/dictionaries";
import { ImageUploader } from "@/components/dashboard/image-uploader";
import { VideoUploader } from "@/components/dashboard/video-uploader";
import { VIDEO_UPLOADS_ENABLED } from "@/lib/features";
import { VariantEditor } from "@/components/dashboard/variant-editor";
import { SaveButton } from "@/components/dashboard/save-button";
import { slugify, stripInvisible } from "@/lib/slug";
import { MAX_BEST_SELLERS, MAX_FEATURED_PRODUCTS } from "@/lib/featured";

export function ProductForm({
  locale,
  dict,
  categories,
  subcategories,
  product,
  canFeature = true,
  isSeller = false,
  featuredCount = 0,
  bestSellerCount = 0,
  onCancel,
  onSaved,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  categories: CategoryRow[];
  subcategories: SubCategoryRow[];
  product?: ProductRow & { sub_category_id?: string | null; sku?: string | null };
  canFeature?: boolean;
  isSeller?: boolean;
  /** Products already flagged as featured, used to enforce the home-page cap. */
  featuredCount?: number;
  /** Products already carrying the "best seller" badge. */
  bestSellerCount?: number;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    saveProduct,
    {},
  );
  const f = dict.fields;
  const v = (dict as any).productValidation ?? {};
  const isAr = locale === "ar";
  const currency = useCurrency(locale);

  const topRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Controlled form state for immediate client-side validation and live feedback
  const [nameAr, setNameAr] = useState(product?.name_ar ?? "");
  const [nameEn, setNameEn] = useState(product?.name_en ?? "");
  const [slug, setSlug] = useState(slugify(product?.slug ?? ""));

  // Featured cap: how many OTHER products hold a slot, so editing an already
  // featured product never looks like it is over the limit.
  const [featured, setFeatured] = useState(product?.is_featured ?? false);
  const otherFeatured = Math.max(
    0,
    featuredCount - (product?.is_featured ? 1 : 0),
  );
  const featuredFull = !featured && otherFeatured >= MAX_FEATURED_PRODUCTS;

  const [bestSeller, setBestSeller] = useState(product?.is_best_seller ?? false);
  const [b2g1, setB2g1] = useState(product?.is_b2g1 ?? false);
  const otherBestSellers = Math.max(
    0,
    bestSellerCount - (product?.is_best_seller ? 1 : 0),
  );
  const bestSellerFull = !bestSeller && otherBestSellers >= MAX_BEST_SELLERS;
  const [sku, setSku] = useState(product?.sku ?? "");
  const [price, setPrice] = useState(
    isSeller && product?.seller_price != null
      ? String(product.seller_price)
      : product?.price !== undefined
        ? String(product.price)
        : "",
  );
  const [comparePrice, setComparePrice] = useState(() => {
    if (!product?.compare_at_price) return "";
    if (isSeller && product?.seller_price != null && product?.price) {
      const p = Number(product.price);
      const sp = Number(product.seller_price);
      if (sp > 0 && p > sp) {
        const rate = (p - sp) / sp;
        const rawSellerCompare = Math.round((Number(product.compare_at_price) / (1 + rate)) * 100) / 100;
        return String(rawSellerCompare);
      }
    }
    return String(product.compare_at_price);
  });
  const [stock, setStock] = useState(product?.stock !== undefined ? String(product.stock) : "0");
  const [selectedCategory, setSelectedCategory] = useState(product?.category_id ?? "");
  const [selectedSubCategory, setSelectedSubCategory] = useState(product?.sub_category_id ?? "");
  const [imageCount, setImageCount] = useState(product?.images?.length ?? 0);

  // Field-level error messages
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (fieldName: string) => {
    if (fieldErrors[fieldName]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  // Sync server errors into state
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
      if (state.fieldErrors) {
        setFieldErrors(state.fieldErrors);
      }
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      Swal.fire({
        toast: true,
        position: "top",
        icon: "error",
        title: state.error,
        showConfirmButton: false,
        timer: 4500,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const filteredSubcategories = subcategories.filter(
    (sub) => sub.category_id === selectedCategory,
  );

  // Client-side validation before dispatching action
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!nameAr.trim()) {
      errors.name_ar = v.nameArRequired || (isAr ? "يرجى إدخال اسم المنتج باللغة العربية." : "Please enter the Arabic name.");
    } else if (nameAr.trim().length < 2) {
      errors.name_ar = v.nameArTooShort || (isAr ? "اسم المنتج بالعربية يجب أن يكون حرفين على الأقل." : "Arabic name must be at least 2 characters.");
    }

    if (!nameEn.trim()) {
      errors.name_en = v.nameEnRequired || (isAr ? "يرجى إدخال اسم المنتج باللغة الإنجليزية." : "Please enter the English name.");
    } else if (nameEn.trim().length < 2) {
      errors.name_en = v.nameEnTooShort || (isAr ? "اسم المنتج بالإنجليزية يجب أن يكون حرفين على الأقل." : "English name must be at least 2 characters.");
    }

    // The server normalises the slug too; only genuinely unusable input (no
    // Latin letter or digit at all) is an error here.
    if (!slugify(slug)) {
      errors.slug =
        v.slugRequired ||
        (isAr
          ? "معرّف الرابط يجب أن يحتوي على حرف إنجليزي أو رقم واحد على الأقل."
          : "The URL slug must contain at least one English letter or number.");
    }

    const priceNum = Number(price);
    if (!price.trim() || isNaN(priceNum) || priceNum <= 0) {
      errors.price = v.priceInvalid || (isAr ? "سعر المنتج يجب أن يكون رقماً أكبر من 0." : "Price must be a valid number greater than 0.");
    }

    if (comparePrice.trim()) {
      const compNum = Number(comparePrice);
      if (isNaN(compNum) || compNum < 0) {
        errors.compare_at_price = v.comparePriceNegative || (isAr ? "السعر قبل الخصم لا يمكن أن يكون سالباً." : "Compare-at price cannot be negative.");
      } else if (compNum > 0 && priceNum > 0 && compNum <= priceNum) {
        errors.compare_at_price = v.comparePriceInvalid || (isAr ? "السعر قبل الخصم يجب أن يكون أكبر من السعر الحالي ليعتبر خصماً." : "Compare-at price must be greater than current price.");
      }
    }

    const stockNum = Number(stock);
    if (stock.trim() && (isNaN(stockNum) || stockNum < 0)) {
      errors.stock = v.stockInvalid || (isAr ? "كمية المخزون لا يمكن أن تكون سالبة." : "Stock quantity cannot be negative.");
    }

    if (!selectedCategory) {
      errors.category_id = v.categoryRequired || (isAr ? "يرجى اختيار القسم التابع له المنتج." : "Please select a category.");
    }

    if (imageCount === 0) {
      errors.images = v.imageRequired || (isAr ? "يرجى إضافة صورة واحدة على الأقل للمنتج." : "Please add at least one product image.");
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      Swal.fire({
        toast: true,
        position: "top",
        icon: "warning",
        title: isAr ? "يرجى ملء الحقول المطلوبة وتصحيح الأخطاء الموضحة." : "Please fill in required fields and fix highlighted errors.",
        showConfirmButton: false,
        timer: 3500,
      });
      return false;
    }

    return true;
  };

  const handleSlugAutoGenerate = () => {
    if (!nameEn.trim()) return;
    setSlug(slugify(nameEn));
    clearFieldError("slug");
  };

  const getInputClass = (hasError?: boolean) =>
    `w-full rounded-sharp border px-3 py-2 text-brand-text outline-none transition-colors ${
      hasError
        ? "border-red-500 bg-red-50/20 text-red-950 focus:border-red-600 focus:ring-1 focus:ring-red-500"
        : "border-brand-secondary/25 bg-white focus:border-brand-primary"
    }`;

  const hasErrors = Object.keys(fieldErrors).length > 0;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(e) => {
        if (!validateForm()) {
          e.preventDefault();
        }
      }}
      className="flex max-h-[80vh] flex-col gap-5 overflow-y-auto px-1 text-sm scroll-smooth"
    >
      <div ref={topRef} />

      <input type="hidden" name="locale" value={locale} />
      {product && <input type="hidden" name="id" value={product.id} />}

      {/* ── Top Error Summary Alert ────────────────────────────────────────── */}
      {(hasErrors || (state.error && !state.ok)) && (
        <div className="rounded-sharp border border-red-200 bg-red-50/90 p-4 text-red-900 shadow-xs animate-fadeIn">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="flex-1 text-xs sm:text-sm">
              <h4 className="font-semibold text-red-800">
                {v.errorsTitle || (isAr ? "يرجى تصحيح الأخطاء التالية قبل الحفظ:" : "Please fix the following errors before saving:")}
              </h4>
              {state.error && !hasErrors && (
                <p className="mt-1 font-medium text-red-700">{state.error}</p>
              )}
              {hasErrors && (
                <ul className="mt-2 list-disc space-y-1 ps-4 text-xs text-red-700">
                  {Object.entries(fieldErrors).map(([key, msg]) => (
                    <li key={key}>{msg}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Names (Arabic & English) ───────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={f.nameAr} required error={fieldErrors.name_ar}>
          <input
            name="name_ar"
            value={nameAr}
            onChange={(e) => {
              setNameAr(e.target.value);
              clearFieldError("name_ar");
            }}
            placeholder={isAr ? "مثال: طقم حلواني جرانيت 10 قطع" : "Arabic name"}
            className={getInputClass(!!fieldErrors.name_ar)}
          />
        </FormField>

        <FormField label={f.nameEn} required error={fieldErrors.name_en}>
          <input
            name="name_en"
            value={nameEn}
            onChange={(e) => {
              setNameEn(e.target.value);
              clearFieldError("name_en");
            }}
            placeholder="e.g. Granite Cookware Set 10 Pieces"
            className={getInputClass(!!fieldErrors.name_en)}
          />
        </FormField>
      </div>

      {/* ── Slug & SKU ─────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label={f.slug}
          required
          error={fieldErrors.slug}
          helper={v.slugHelper}
        >
          <div className="flex gap-2">
            <input
              name="slug"
              value={slug}
              onChange={(e) => {
                // Invisible characters come in with pasted text and used to make
                // a perfectly normal-looking slug fail validation.
                setSlug(stripInvisible(e.target.value));
                clearFieldError("slug");
              }}
              onBlur={(e) => {
                const cleaned = slugify(e.target.value);
                if (cleaned && cleaned !== e.target.value) setSlug(cleaned);
              }}
              placeholder="e.g. granite-cookware-set-10pcs"
              className={getInputClass(!!fieldErrors.slug)}
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleSlugAutoGenerate}
              title={v.generateSlug || (isAr ? "توليد تلقائي من الاسم الإنجليزي" : "Auto-generate from English name")}
              className="inline-flex shrink-0 items-center gap-1 rounded-sharp border border-brand-secondary/25 bg-brand-bg px-2.5 py-2 text-xs font-medium text-brand-text transition-colors hover:border-brand-primary hover:text-brand-primary"
            >
              <Sparkles size={14} className="text-brand-primary" />
              <span className="hidden sm:inline">{v.generateSlug || (isAr ? "توليد" : "Auto")}</span>
            </button>
          </div>
        </FormField>

        <FormField label={f.sku} error={fieldErrors.sku}>
          <input
            name="sku"
            value={sku}
            onChange={(e) => {
              setSku(e.target.value);
              clearFieldError("sku");
            }}
            placeholder="e.g. MB-PRD-001"
            className={getInputClass(!!fieldErrors.sku)}
            dir="ltr"
          />
        </FormField>
      </div>

      {/* ── Price, Compare Price, Stock ────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label={f.price} required error={fieldErrors.price}>
          <input
            name="price"
            type="number"
            step="0.01"
            min="0"
            value={price}
            onChange={(e) => {
              setPrice(e.target.value);
              clearFieldError("price");
            }}
            placeholder="0.00"
            className={getInputClass(!!fieldErrors.price)}
          />
        </FormField>

        <FormField label={f.comparePrice} error={fieldErrors.compare_at_price}>
          <input
            name="compare_at_price"
            type="number"
            step="0.01"
            min="0"
            value={comparePrice}
            onChange={(e) => {
              setComparePrice(e.target.value);
              clearFieldError("compare_at_price");
            }}
            placeholder={isAr ? "اختياري (سعر قبل الخصم)" : "Optional"}
            className={getInputClass(!!fieldErrors.compare_at_price)}
          />
        </FormField>

        <FormField label={f.stock} error={fieldErrors.stock}>
          <input
            name="stock"
            type="number"
            min="0"
            value={stock}
            onChange={(e) => {
              setStock(e.target.value);
              clearFieldError("stock");
            }}
            placeholder="0"
            className={getInputClass(!!fieldErrors.stock)}
          />
        </FormField>
      </div>

      {/* ── Commission Preview (seller only) ──────────────────────────── */}
      {isSeller && (() => {
        const p = Number(price);
        if (!p || p <= 0) return null;
        const c = calcCommission(p);
        const comp = Number(comparePrice);
        const hasValidCompare = comp > 0 && comp > p;
        const finalCompare = hasValidCompare ? Math.round(comp * (1 + c.rate) * 100) / 100 : null;
        const discountPct = finalCompare ? Math.round((1 - c.finalPrice / finalCompare) * 100) : null;

        return (
          <div className="rounded-sharp border border-brand-alert/30 bg-brand-alert/5 p-4 text-sm">
            <p className="mb-2 font-semibold text-brand-text">
              {isAr ? "تفاصيل العمولة والأسعار" : "Commission & Pricing Details"}
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="flex flex-col items-center gap-1 rounded-sharp bg-white p-2 border border-brand-secondary/10">
                <span className="text-brand-text/50">{isAr ? "سعرك" : "Your price"}</span>
                <span className="font-mono font-bold text-brand-text">{p.toLocaleString()} {currency}</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-sharp bg-white p-2 border border-brand-secondary/10">
                <span className="text-brand-text/50">{isAr ? "العمولة" : "Commission"} ({Math.round(c.rate * 100)}%)</span>
                <span className="font-mono font-bold text-brand-alert">{c.commission.toLocaleString()} {currency}</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-sharp bg-brand-primary/5 p-2 border border-brand-primary/20">
                <span className="text-brand-text/50">{isAr ? "سعر البيع للعميل" : "Customer price"}</span>
                <span className="font-mono font-bold text-brand-primary">{c.finalPrice.toLocaleString()} {currency}</span>
              </div>
            </div>
            {finalCompare && discountPct !== null && (
              <div className="mt-2 flex items-center justify-between rounded-sharp bg-brand-primary/5 px-3 py-1.5 text-xs text-brand-text border border-brand-primary/10">
                <span>
                  {isAr ? "السعر قبل الخصم للعميل:" : "Customer compare-at price:"}{" "}
                  <strong className="font-mono line-through text-brand-text/60">{finalCompare.toLocaleString()} {currency}</strong>
                </span>
                <span className="font-semibold text-brand-primary">
                  {isAr ? `خصم ${discountPct}%` : `${discountPct}% OFF`}
                </span>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── Description (Arabic & English) ─────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={f.descAr}>
          <textarea
            name="description_ar"
            rows={2}
            defaultValue={product?.description_ar ?? ""}
            placeholder={isAr ? "وصف تفصيلي ومميزات المنتج..." : "Arabic description"}
            className={getInputClass(false)}
          />
        </FormField>
        <FormField label={f.descEn}>
          <textarea
            name="description_en"
            rows={2}
            defaultValue={product?.description_en ?? ""}
            placeholder="Detailed English description..."
            className={getInputClass(false)}
          />
        </FormField>
      </div>

      {/* ── Category & Sub-category ────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={f.category} required error={fieldErrors.category_id}>
          <select
            name="category_id"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              clearFieldError("category_id");
            }}
            className={getInputClass(!!fieldErrors.category_id)}
          >
            <option value="">-- {f.none} --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === "ar" ? c.name_ar : c.name_en}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label={locale === "ar" ? "القسم الفرعي" : "Sub-category"}>
          <select
            name="sub_category_id"
            value={selectedSubCategory}
            onChange={(e) => setSelectedSubCategory(e.target.value)}
            className={getInputClass(false)}
          >
            <option value="">{f.none}</option>
            {filteredSubcategories.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {locale === "ar" ? sub.name_ar : sub.name_en}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      {/* ── Product Variants / Sizes ─────────────────────────────────────── */}
      <div className="flex flex-col gap-1">
        <VariantEditor
          initialVariants={product?.variants}
          locale={locale}
        />
        {fieldErrors.variants && (
          <span className="flex items-center gap-1 text-xs font-medium text-red-600 animate-fadeIn mt-1">
            <AlertCircle size={13} className="shrink-0" />
            {fieldErrors.variants}
          </span>
        )}
      </div>

      {/* ── Image Uploader ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-brand-text">
            {f.image} ({isAr ? "حتى 5 صور" : "up to 5 images"}) <span className="text-red-500 font-bold">*</span>
          </span>
          <span className="text-xs text-brand-text/50">
            {isAr ? "صورة واحدة على الأقل مطلوبة" : "At least 1 image is required"}
          </span>
        </div>
        <ImageUploader
          existing={product?.images ?? []}
          max={5}
          locale={locale}
          error={fieldErrors.images}
          onCountChange={(count) => {
            setImageCount(count);
            if (count > 0) clearFieldError("images");
          }}
        />
      </div>

      {/* ── Video Uploader ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-brand-text">
          {isAr ? "فيديو المنتج (اختياري)" : "Product Video (Optional)"}
        </span>
        {VIDEO_UPLOADS_ENABLED ? (
          <VideoUploader existingUrl={product?.video_url} locale={locale} />
        ) : (
          <>
            {/* Carry any existing video through untouched while uploads are off. */}
            <input type="hidden" name="kept_video_url" value={product?.video_url ?? ""} />
            <p className="flex items-center gap-2 rounded-sharp border border-dashed border-brand-secondary/30 bg-brand-bg px-4 py-3 text-sm text-brand-text/70">
              <Clock size={16} className="shrink-0 text-brand-primary" />
              {isAr
                ? "إرفاق الفيديو غير متاح حالياً — سيكون متاحاً قريباً."
                : "Video attachments are not available right now — coming soon."}
            </p>
          </>
        )}
      </div>

      {/* ── Active / Featured Checkboxes ───────────────────────────────────── */}
      <div className="flex flex-wrap gap-6 text-sm">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            name="is_active"
            defaultChecked={product ? product.is_active : true}
            className="h-4 w-4 rounded border-brand-secondary/30 text-brand-primary focus:ring-brand-primary"
          />
          {f.active}
        </label>
        {canFeature && (
          <div className="flex flex-col gap-1">
            {/*
              Tells saveProduct the curation checkboxes were actually on screen.
              An unticked checkbox and an absent one look identical in form data,
              so without this marker a form that never showed them would read as
              "untick both" and wipe the product's flags.
            */}
            <input type="hidden" name="curation_controls" value="1" />
            <label
              className={`flex items-center gap-2 select-none ${
                featuredFull ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              }`}
            >
              <input
                type="checkbox"
                name="is_featured"
                checked={featured}
                disabled={featuredFull}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-brand-secondary/30 text-brand-primary focus:ring-brand-primary disabled:cursor-not-allowed"
              />
              {f.featured}
            </label>
            <span
              className={`text-xs ${
                featuredFull ? "font-medium text-brand-primary" : "text-brand-text/55"
              }`}
            >
              {featuredFull
                ? isAr
                  ? `وصلت للحد الأقصى (${MAX_FEATURED_PRODUCTS}). أزل التمييز عن منتج آخر أولاً.`
                  : `Limit reached (${MAX_FEATURED_PRODUCTS}). Un-feature another product first.`
                : isAr
                  ? `${otherFeatured} من ${MAX_FEATURED_PRODUCTS} مميزة — متبقي ${MAX_FEATURED_PRODUCTS - otherFeatured}`
                  : `${otherFeatured} of ${MAX_FEATURED_PRODUCTS} featured — ${MAX_FEATURED_PRODUCTS - otherFeatured} left`}
            </span>
          </div>
        )}

        {canFeature && (
          <div className="flex flex-col gap-1">
            <label
              className={`flex items-center gap-2 select-none ${
                bestSellerFull ? "cursor-not-allowed opacity-60" : "cursor-pointer"
              }`}
            >
              <input
                type="checkbox"
                name="is_best_seller"
                checked={bestSeller}
                disabled={bestSellerFull}
                onChange={(e) => setBestSeller(e.target.checked)}
                className="h-4 w-4 rounded border-brand-secondary/30 text-brand-primary focus:ring-brand-primary disabled:cursor-not-allowed"
              />
              {isAr ? "الأكثر مبيعاً" : "Best seller"}
            </label>
            <span
              className={`text-xs ${
                bestSellerFull ? "font-medium text-brand-primary" : "text-brand-text/55"
              }`}
            >
              {bestSellerFull
                ? isAr
                  ? `وصلت للحد الأقصى (${MAX_BEST_SELLERS}). أزل التحديد عن منتج آخر أولاً.`
                  : `Limit reached (${MAX_BEST_SELLERS}). Un-select another product first.`
                : isAr
                  ? `${otherBestSellers} من ${MAX_BEST_SELLERS} — متبقي ${MAX_BEST_SELLERS - otherBestSellers}`
                  : `${otherBestSellers} of ${MAX_BEST_SELLERS} — ${MAX_BEST_SELLERS - otherBestSellers} left`}
            </span>
          </div>
        )}

        {canFeature && (
          <div className="flex flex-col gap-1 rounded-sharp border border-emerald-500/25 bg-emerald-500/5 p-3">
            <label className="flex items-center gap-2 select-none cursor-pointer">
              <input
                type="checkbox"
                name="is_b2g1"
                checked={b2g1}
                onChange={(e) => setB2g1(e.target.checked)}
                className="h-4 w-4 rounded border-brand-secondary/30 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="font-semibold text-emerald-800 dark:text-emerald-400">
                {isAr ? "🎁 عرض 2+1 هدية (اشتري 2 واحصل على الثالث مجاناً)" : "🎁 Buy 2 Get 1 Free Offer (B2G1)"}
              </span>
            </label>
            <span className="text-xs text-brand-text/65 ps-6">
              {isAr
                ? "عند تفعيل هذا العرض، سيحصل العميل تلقائياً على خصم 100% على كل قطعة ثالثة من هذا المنتج في السلة والشيك أوت (مع إمكانية تنويع المقاسات والألوان)."
                : "When enabled, buying 2 pieces of this product grants the 3rd piece for free in cart and checkout."}
            </span>
          </div>
        )}
      </div>

      {/* ── Action Buttons ─────────────────────────────────────────────────── */}
      <div className="mt-6 flex gap-3 border-t border-brand-secondary/15 pt-4">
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

function FormField({
  label,
  required,
  error,
  helper,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  helper?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-brand-text">
          {label} {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        {helper && <span className="text-[11px] text-brand-text/50">{helper}</span>}
      </div>
      {children}
      {error && (
        <span className="flex items-center gap-1 text-xs font-medium text-red-600 animate-fadeIn">
          <AlertCircle size={13} className="shrink-0" />
          {error}
        </span>
      )}
    </div>
  );
}

