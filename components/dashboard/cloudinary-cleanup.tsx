"use client";

import { useState, useTransition } from "react";
import Swal from "sweetalert2";
import { ImageOff, Loader2, ScanSearch, Trash2 } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import {
  deleteUnusedImages,
  scanUnusedImages,
  type CleanupSummary,
} from "@/lib/cloudinary-cleanup-actions";

const FOLDER_LABELS: Record<string, { ar: string; en: string }> = {
  "mosaad-baba/products": { ar: "صور المنتجات", en: "Product images" },
  "mosaad-baba/products/videos": { ar: "فيديوهات المنتجات", en: "Product videos" },
  "mosaad-baba/categories": { ar: "صور الأقسام", en: "Category images" },
  "mosaad-baba/hero": { ar: "صور الهيرو", en: "Hero images" },
  "mosaad-baba/headers": { ar: "البانرات", en: "Banners" },
  "mosaad-baba/importers": { ar: "صور المستوردين", en: "Importer images" },
};

function formatSize(bytes: number, isAr: boolean): string {
  const mb = bytes / 1048576;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} ${isAr ? "جيجا" : "GB"}`;
  return `${mb.toFixed(1)} ${isAr ? "ميجا" : "MB"}`;
}

/**
 * Admin tool: find Cloudinary files no longer referenced by anything in the
 * database (replaced photos, deleted products, abandoned uploads) and delete
 * them. Two steps on purpose — scan, look, then confirm.
 */
export function CloudinaryCleanup({ locale }: { locale: string }) {
  const isAr = locale === "ar";
  const [summary, setSummary] = useState<CleanupSummary | null>(null);
  const [scanning, startScan] = useTransition();
  const [deleting, startDelete] = useTransition();

  const scan = () =>
    startScan(async () => {
      const res = await scanUnusedImages(locale);
      setSummary(res);
    });

  const remove = async () => {
    if (!summary || summary.unusedCount === 0) return;
    const confirmed = await Swal.fire({
      icon: "warning",
      title: isAr ? "حذف نهائي؟" : "Delete permanently?",
      html: isAr
        ? `سيتم حذف <b>${summary.unusedCount}</b> ملف (${formatSize(summary.unusedBytes, true)}) من Cloudinary نهائياً.<br/>لا يمكن التراجع عن هذه الخطوة.`
        : `<b>${summary.unusedCount}</b> files (${formatSize(summary.unusedBytes, false)}) will be permanently deleted from Cloudinary.<br/>This cannot be undone.`,
      showCancelButton: true,
      confirmButtonText: isAr ? "نعم، احذف" : "Yes, delete",
      cancelButtonText: isAr ? "إلغاء" : "Cancel",
      confirmButtonColor: "#dc2626",
      focusCancel: true,
    });
    if (!confirmed.isConfirmed) return;

    startDelete(async () => {
      const res = await deleteUnusedImages(locale, summary.unusedCount);
      if (res.ok) {
        await Swal.fire({
          icon: "success",
          title: isAr ? "تم الحذف" : "Deleted",
          text: isAr
            ? `تم حذف ${res.deleted} ملف ووفّرت ${formatSize(res.freedBytes, true)}.`
            : `Deleted ${res.deleted} files, freed ${formatSize(res.freedBytes, false)}.`,
          confirmButtonColor: "#c85a32",
        });
      } else {
        await Swal.fire({
          icon: res.deleted > 0 ? "warning" : "error",
          title: isAr ? "لم يكتمل الحذف" : "Deletion incomplete",
          text:
            res.error ??
            (isAr
              ? `تم حذف ${res.deleted} وفشل ${res.failed}.`
              : `${res.deleted} deleted, ${res.failed} failed.`),
          confirmButtonColor: "#c85a32",
        });
      }
      setSummary(await scanUnusedImages(locale));
    });
  };

  const busy = scanning || deleting;
  const folders = summary
    ? Object.entries(summary.byFolder).sort((a, b) => b[1].bytes - a[1].bytes)
    : [];

  return (
    <section className="mt-10 rounded-sharp border border-brand-secondary/15 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-arabic text-lg font-bold text-brand-text">
            <ImageOff size={20} className="text-brand-primary" />
            {isAr ? "الصور غير المستخدمة على Cloudinary" : "Unused images on Cloudinary"}
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-brand-text/60">
            {isAr
              ? "الصور اللي اتبدلت أو اتشالت أو منتجها اتحذف بتفضل على Cloudinary وبتاخد مساحة. الفحص بيقارن كل الملفات بكل الصور المسجلة في قاعدة البيانات، والحذف ميلمسش أي صورة مستخدمة أو اترفعت في آخر 24 ساعة."
              : "Replaced or removed photos, and images of deleted products, stay on Cloudinary and take up space. The scan compares every file to every image stored in the database; deletion never touches anything in use or uploaded in the last 24 hours."}
          </p>
        </div>
        <button
          type="button"
          onClick={scan}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary px-4 py-2.5 text-sm font-semibold text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg disabled:opacity-50"
        >
          {scanning ? <Loader2 size={16} className="animate-spin" /> : <ScanSearch size={16} />}
          {scanning
            ? isAr
              ? "جاري الفحص…"
              : "Scanning…"
            : isAr
              ? "فحص الصور"
              : "Scan images"}
        </button>
      </div>

      {summary && !summary.ok && summary.error && (
        <p className="mt-4 rounded-sharp border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {summary.error}
        </p>
      )}

      {summary && summary.totalAssets > 0 && (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat
              label={isAr ? "كل الملفات" : "All files"}
              value={`${summary.totalAssets}`}
              sub={formatSize(summary.totalBytes, isAr)}
            />
            <Stat
              label={isAr ? "مستخدمة" : "In use"}
              value={`${summary.referencedFound}`}
              sub={formatSize(summary.totalBytes - summary.unusedBytes, isAr)}
            />
            <Stat
              label={isAr ? "غير مستخدمة" : "Unused"}
              value={`${summary.unusedCount}`}
              sub={formatSize(summary.unusedBytes, isAr)}
              highlight={summary.unusedCount > 0}
            />
          </div>

          <table className="mt-4 w-full text-start text-xs">
            <tbody className="divide-y divide-brand-secondary/10">
              {folders.map(([folder, f]) => (
                <tr key={folder}>
                  <td className="py-1.5 font-medium text-brand-text">
                    {FOLDER_LABELS[folder]?.[isAr ? "ar" : "en"] ?? folder}
                  </td>
                  <td className="py-1.5 text-brand-text/60">
                    {f.assets} · {formatSize(f.bytes, isAr)}
                  </td>
                  <td className="py-1.5 text-end font-semibold text-brand-primary">
                    {f.unused > 0
                      ? `${isAr ? "غير مستخدم" : "unused"}: ${f.unused} · ${formatSize(f.unusedBytes, isAr)}`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {summary.tooRecent > 0 && (
            <p className="mt-3 text-xs text-brand-text/55">
              {isAr
                ? `${summary.tooRecent} ملف غير مرتبط لكن اترفع في آخر 24 ساعة — متسابين احتياطياً.`
                : `${summary.tooRecent} unreferenced files are under 24 hours old and are left alone.`}
            </p>
          )}

          {summary.preview.length > 0 && (
            <>
              <p className="mt-5 text-xs font-semibold text-brand-text/70">
                {isAr ? "أمثلة من اللي هيتحذف (الأكبر حجماً):" : "Examples of what will be deleted (largest first):"}
              </p>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {summary.preview.map((p) => (
                  <div
                    key={p.url}
                    className="relative aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15 bg-brand-bg"
                    title={`${p.folder} · ${formatSize(p.bytes, isAr)}`}
                  >
                    <SafeImage cldWidth={160} src={p.url} alt="" fill sizes="80px" className="object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center font-mono text-[10px] text-white">
                      {formatSize(p.bytes, isAr)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {summary.ok && summary.unusedCount > 0 && (
            <button
              type="button"
              onClick={() => void remove()}
              disabled={busy}
              className="mt-5 inline-flex items-center gap-2 rounded-sharp bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              {deleting
                ? isAr
                  ? "جاري الحذف…"
                  : "Deleting…"
                : isAr
                  ? `حذف ${summary.unusedCount} ملف (${formatSize(summary.unusedBytes, true)})`
                  : `Delete ${summary.unusedCount} files (${formatSize(summary.unusedBytes, false)})`}
            </button>
          )}

          {summary.ok && summary.unusedCount === 0 && (
            <p className="mt-4 text-sm font-medium text-green-700">
              {isAr ? "مفيش صور غير مستخدمة. ✓" : "No unused images. ✓"}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-sharp border p-3 ${
        highlight ? "border-brand-primary/40 bg-brand-primary/5" : "border-brand-secondary/15"
      }`}
    >
      <p className="text-xs text-brand-text/60">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-bold ${highlight ? "text-brand-primary" : "text-brand-text"}`}>
        {value}
      </p>
      <p className="text-xs text-brand-text/55">{sub}</p>
    </div>
  );
}
