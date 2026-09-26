"use client";

import { useState } from "react";
import { SafeImage } from "@/components/safe-image";
import {
  Search,
  Building2,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  ShieldCheck,
  Package,
  Layers,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  ShoppingBag,
  Pin,
} from "lucide-react";
import { ImporterOrderModal } from "@/components/importers/importer-order-modal";
import type { Importer } from "@/lib/importer-types";
import type { Dictionary } from "@/i18n/dictionaries";

export function ImportersDirectory({
  locale,
  importers,
  dict,
}: {
  locale: string;
  importers: Importer[];
  dict: Dictionary;
}) {
  const [query, setQuery] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("all");
  const [activeModalImporter, setActiveModalImporter] = useState<Importer | null>(null);
  const [orderModalImporter, setOrderModalImporter] = useState<Importer | null>(null);
  const isAr = locale === "ar";

  // Extract all unique specialties
  const allSpecialties = Array.from(
    new Set(
      importers.flatMap((imp) => {
        const specs = (isAr ? imp.specialties_ar : (imp.specialties_en || imp.specialties_ar)) || "";
        return specs.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
      }),
    ),
  );

  const filtered = importers.filter((imp) => {
    const q = query.toLowerCase().trim();
    const matchesQuery =
      !q ||
      imp.name_ar?.toLowerCase().includes(q) ||
      imp.name_en?.toLowerCase().includes(q) ||
      imp.specialties_ar?.toLowerCase().includes(q) ||
      imp.specialties_en?.toLowerCase().includes(q) ||
      imp.description_ar?.toLowerCase().includes(q);

    if (!matchesQuery) return false;

    if (selectedSpecialty !== "all") {
      const specs = (isAr ? imp.specialties_ar : (imp.specialties_en || imp.specialties_ar)) || "";
      const list = specs.split(/[,،]/).map((s) => s.trim());
      if (!list.includes(selectedSpecialty)) return false;
    }

    return true;
  });

  return (
    <div className="flex flex-col gap-8">
      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-4 rounded-sharp border border-brand-secondary/15 bg-white p-6 shadow-sm">
        <div className="relative w-full">
          <Search
            size={20}
            className="absolute start-4 top-1/2 -translate-y-1/2 text-brand-secondary/50"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? "ابحث باسم المستورد، الشركة، أو نوع المنتجات المستوردة..."
                : "Search by importer name, company, or specialized imported goods..."
            }
            className="w-full rounded-sharp border border-brand-secondary/20 bg-brand-bg/50 ps-12 pe-4 py-3 text-sm text-brand-text outline-none focus:border-brand-primary focus:bg-white transition-all"
          />
        </div>

        {/* Filter Chips */}
        {allSpecialties.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-brand-secondary/10">
            <span className="text-xs font-semibold text-brand-text/60 me-1">
              {isAr ? "التصنيف:" : "Filter by:"}
            </span>
            <button
              type="button"
              onClick={() => setSelectedSpecialty("all")}
              className={`rounded-sharp px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedSpecialty === "all"
                  ? "bg-brand-primary text-brand-bg"
                  : "bg-brand-secondary/10 text-brand-secondary hover:bg-brand-secondary/20"
              }`}
            >
              {isAr ? "الكل" : "All"} ({importers.length})
            </button>
            {allSpecialties.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialty(spec)}
                className={`rounded-sharp px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedSpecialty === spec
                    ? "bg-brand-primary text-brand-bg"
                    : "bg-brand-secondary/10 text-brand-secondary hover:bg-brand-secondary/20"
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-brand-text/60">
        <span>
          {isAr
            ? `المستوردون المعتمدون (${filtered.length})`
            : `Verified Importers (${filtered.length})`}
        </span>
      </div>

      {/* Grid of Importers */}
      {filtered.length === 0 ? (
        <div className="rounded-sharp border border-dashed border-brand-secondary/30 bg-white p-16 text-center text-brand-text/60">
          <Building2 size={48} className="mx-auto mb-3 text-brand-secondary/40" />
          <h3 className="text-lg font-bold text-brand-text mb-1">
            {isAr ? "لا توجد نتائج مطابقة" : "No matching importers"}
          </h3>
          <p className="text-xs text-brand-text/50">
            {isAr
              ? "جرب البحث بكلمات مختلفة أو اختر تصنيفاً آخر."
              : "Try searching with different terms or selecting another specialty filter."}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((imp) => {
            const hasImages = imp.images && imp.images.length > 0;
            const specialtiesList = (isAr ? imp.specialties_ar : (imp.specialties_en || imp.specialties_ar))
              ?.split(/[,،]/)
              .map((s) => s.trim())
              .filter(Boolean);

            return (
              <div
                key={imp.id}
                className="group flex flex-col justify-between rounded-sharp border border-brand-secondary/15 bg-white overflow-hidden shadow-sm transition-all hover:border-brand-primary/60 hover:shadow-md"
              >
                <div>
                  {/* Images Showcase */}
                  <div className="relative bg-brand-bg">
                    {hasImages ? (
                      <ImporterImageGallery images={imp.images} alt={imp.name_ar} />
                    ) : (
                      <div className="flex aspect-video w-full items-center justify-center bg-brand-secondary/5 text-brand-secondary/40">
                        <Building2 size={48} />
                      </div>
                    )}
                    <div className="absolute top-3 end-3 flex items-center gap-1.5">
                      {imp.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-sharp bg-amber-500/90 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-white shadow">
                          <Pin size={11} className="fill-white" />
                          {isAr ? "مثبت ومميز" : "Featured"}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-sharp bg-brand-secondary/90 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-brand-bg shadow">
                        <ShieldCheck size={13} className="text-brand-primary" />
                        {isAr ? "مستورد معتمد" : "Verified"}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-6">
                    {/* Company Name */}
                    <div className="mb-3">
                      <h2 className="font-arabic text-xl font-bold text-brand-text group-hover:text-brand-primary transition-colors">
                        {isAr ? imp.name_ar : (imp.name_en || imp.name_ar)}
                      </h2>
                      {imp.name_en && isAr && (
                        <p className="text-xs font-mono text-brand-text/50 mt-0.5" dir="ltr">
                          {imp.name_en}
                        </p>
                      )}
                    </div>

                    {/* Specialties */}
                    <div className="mb-4">
                      <div className="flex items-center gap-1 text-xs font-semibold text-brand-secondary mb-2">
                        <Package size={14} />
                        <span>{isAr ? "المنتجات المتخصص بها:" : "Specialized In:"}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {specialtiesList.map((spec, i) => (
                          <span
                            key={i}
                            className="rounded-sharp bg-brand-primary/10 px-2.5 py-1 text-xs font-medium text-brand-primary"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Description */}
                    <div className="mb-4">
                      <p className="line-clamp-4 text-xs text-brand-text/75 leading-relaxed">
                        {isAr ? imp.description_ar : (imp.description_en || imp.description_ar)}
                      </p>
                      {((isAr ? imp.description_ar : (imp.description_en || imp.description_ar))?.length ?? 0) > 150 && (
                        <button
                          type="button"
                          onClick={() => setActiveModalImporter(imp)}
                          className="mt-1 text-xs font-bold text-brand-primary hover:underline"
                        >
                          {isAr ? "عرض التفاصيل الكاملة ←" : "View full details →"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="border-t border-brand-secondary/10 bg-brand-bg/40 p-4 flex flex-col gap-2.5">
                  {/* Primary Order Button */}
                  <button
                    type="button"
                    onClick={() => setOrderModalImporter(imp)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-sharp bg-brand-primary py-2.5 px-4 text-xs font-bold text-brand-bg transition-colors hover:bg-brand-primary/90 shadow-sm"
                  >
                    <ShoppingBag size={15} />
                    <span>{isAr ? "طلب بضاعة من المستورد" : "Request Goods from Importer"}</span>
                  </button>

                  {/* Direct contact buttons */}
                  <div className="flex items-center gap-2 w-full">
                    {imp.whatsapp && (
                      <a
                        href={`https://wa.me/${imp.whatsapp.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-sharp bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition-transform hover:scale-[1.02] shadow-sm"
                      >
                        <MessageCircle size={14} />
                        <span>{isAr ? "واتساب" : "WhatsApp"}</span>
                      </a>
                    )}
                    {imp.phone && (
                      <a
                        href={`tel:${imp.phone.replace(/[^\d+]/g, "")}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-sharp border border-brand-secondary/25 bg-white px-3 py-2 text-xs font-bold text-brand-text transition-colors hover:border-brand-primary hover:text-brand-primary"
                      >
                        <Phone size={13} />
                        <span>{isAr ? "اتصال" : "Call"}</span>
                      </a>
                    )}
                    {imp.email && (
                      <a
                        href={`mailto:${imp.email.trim()}`}
                        className="inline-flex items-center justify-center rounded-sharp border border-brand-secondary/25 bg-white p-2 text-brand-text transition-colors hover:border-brand-primary hover:text-brand-primary"
                        title={imp.email}
                      >
                        <Mail size={14} />
                      </a>
                    )}
                    {imp.website && (
                      <a
                        href={imp.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-sharp border border-brand-secondary/25 bg-white p-2 text-brand-text transition-colors hover:border-brand-primary hover:text-brand-primary"
                        title={imp.website}
                      >
                        <Globe size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Details Modal */}
      {activeModalImporter && (
        <ImporterDetailsModal
          locale={locale}
          importer={activeModalImporter}
          onClose={() => setActiveModalImporter(null)}
          onOrderClick={() => {
            const imp = activeModalImporter;
            setActiveModalImporter(null);
            setOrderModalImporter(imp);
          }}
        />
      )}

      {/* Order Request Modal */}
      {orderModalImporter && (
        <ImporterOrderModal
          locale={locale}
          importer={orderModalImporter}
          onClose={() => setOrderModalImporter(null)}
        />
      )}
    </div>
  );
}

function ImporterImageGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);

  if (images.length === 1) {
    return (
      <div className="relative aspect-video w-full overflow-hidden">
        <SafeImage
              cldWidth={800}
          src={images[0]}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden">
      <SafeImage
              cldWidth={800}
        src={images[index]}
        alt={alt}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        className="object-cover transition-all"
      />
      <div className="absolute inset-0 flex items-center justify-between p-2 pointer-events-none">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
          }}
          className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
          aria-label="Previous image"
        >
          <ChevronRight size={16} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
          }}
          className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
          aria-label="Next image"
        >
          <ChevronLeft size={16} />
        </button>
      </div>
      <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1.5">
        {images.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full transition-all ${
              i === index ? "w-5 bg-brand-primary" : "w-1.5 bg-white/70"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function ImporterDetailsModal({
  locale,
  importer,
  onClose,
  onOrderClick,
}: {
  locale: string;
  importer: Importer;
  onClose: () => void;
  onOrderClick: () => void;
}) {
  const isAr = locale === "ar";
  const specialtiesList = (isAr ? importer.specialties_ar : (importer.specialties_en || importer.specialties_ar))
    ?.split(/[,،]/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-sharp border border-brand-secondary/20 bg-white p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 end-4 flex h-8 w-8 items-center justify-center rounded-full bg-brand-secondary/10 text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
        >
          <X size={18} />
        </button>

        {/* Gallery */}
        {importer.images && importer.images.length > 0 && (
          <div className="mb-6">
            <div className={`grid gap-3 ${importer.images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
              {importer.images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative aspect-video w-full overflow-hidden rounded-sharp border border-brand-secondary/20 bg-brand-bg"
                >
                  <SafeImage
              cldWidth={800}
                    src={img}
                    alt={importer.name_ar}
                    fill
                    sizes="400px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Title */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h2 className="font-arabic text-2xl font-bold text-brand-text">
              {isAr ? importer.name_ar : (importer.name_en || importer.name_ar)}
            </h2>
            {importer.is_pinned && (
              <span className="inline-flex items-center gap-1 rounded-sharp bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-xs font-bold text-amber-700">
                <Pin size={12} className="fill-amber-600" />
                {isAr ? "شريك مميز ومثبت" : "Featured"}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-sharp bg-brand-secondary/10 px-2 py-0.5 text-xs font-semibold text-brand-secondary">
              <ShieldCheck size={14} className="text-brand-primary" />
              {isAr ? "معتمد" : "Verified"}
            </span>
          </div>
          {importer.name_en && isAr && (
            <p className="text-sm font-mono text-brand-text/50" dir="ltr">
              {importer.name_en}
            </p>
          )}
        </div>

        {/* Primary Order CTA in Modal */}
        <button
          type="button"
          onClick={onOrderClick}
          className="mb-6 w-full inline-flex items-center justify-center gap-2 rounded-sharp bg-brand-primary py-3 px-6 text-sm font-bold text-brand-bg transition-colors hover:bg-brand-primary/90 shadow-md"
        >
          <ShoppingBag size={18} />
          <span>{isAr ? "تقديم طلب توريد / بضاعة من هذا المستورد" : "Submit Supply Order from this Importer"}</span>
        </button>

        {/* Specialties */}
        <div className="mb-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand-secondary mb-2">
            {isAr ? "المنتجات المتخصص في استيرادها" : "Specialized Imported Products"}
          </h4>
          <div className="flex flex-wrap gap-2">
            {specialtiesList.map((spec, i) => (
              <span
                key={i}
                className="rounded-sharp bg-brand-primary/10 px-3 py-1 text-xs font-semibold text-brand-primary"
              >
                {spec}
              </span>
            ))}
          </div>
        </div>

        {/* Full Description */}
        <div className="mb-6">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand-secondary mb-2">
            {isAr ? "نبذة تفصيلية عن المستورد" : "Importer Overview & Details"}
          </h4>
          <p className="whitespace-pre-line text-sm text-brand-text/80 leading-relaxed bg-brand-bg/40 p-4 rounded-sharp border border-brand-secondary/10">
            {isAr ? importer.description_ar : (importer.description_en || importer.description_ar)}
          </p>
        </div>

        {/* Contact info & actions */}
        <div className="border-t border-brand-secondary/15 pt-5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-brand-secondary mb-3">
            {isAr ? "بيانات وقنوات التواصل المباشر" : "Direct Contact Channels"}
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {importer.whatsapp && (
              <a
                href={`https://wa.me/${importer.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-sharp border border-brand-secondary/20 bg-white p-3 text-brand-text transition-colors hover:border-[#25D366]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-[#25D366]/15 text-[#25D366]">
                  <MessageCircle size={20} />
                </span>
                <div>
                  <span className="block text-xs text-brand-text/50">{isAr ? "واتساب مباشر" : "Direct WhatsApp"}</span>
                  <span className="font-mono text-sm font-bold" dir="ltr">{importer.whatsapp}</span>
                </div>
              </a>
            )}

            {importer.phone && (
              <a
                href={`tel:${importer.phone.replace(/[^\d+]/g, "")}`}
                className="flex items-center gap-3 rounded-sharp border border-brand-secondary/20 bg-white p-3 text-brand-text transition-colors hover:border-brand-primary"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                  <Phone size={20} />
                </span>
                <div>
                  <span className="block text-xs text-brand-text/50">{isAr ? "رقم الهاتف" : "Phone Number"}</span>
                  <span className="font-mono text-sm font-bold" dir="ltr">{importer.phone}</span>
                </div>
              </a>
            )}

            {importer.email && (
              <a
                href={`mailto:${importer.email.trim()}`}
                className="flex items-center gap-3 rounded-sharp border border-brand-secondary/20 bg-white p-3 text-brand-text transition-colors hover:border-brand-primary"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                  <Mail size={20} />
                </span>
                <div>
                  <span className="block text-xs text-brand-text/50">{isAr ? "البريد الإلكتروني" : "Email"}</span>
                  <span className="text-sm font-bold truncate max-w-[180px]">{importer.email}</span>
                </div>
              </a>
            )}

            {importer.website && (
              <a
                href={importer.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-sharp border border-brand-secondary/20 bg-white p-3 text-brand-text transition-colors hover:border-brand-primary"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                  <Globe size={20} />
                </span>
                <div>
                  <span className="block text-xs text-brand-text/50">{isAr ? "الموقع الإلكتروني" : "Website"}</span>
                  <span className="text-sm font-bold text-brand-primary truncate max-w-[180px]">
                    {importer.website.replace(/^https?:\/\//, "")}
                  </span>
                </div>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
