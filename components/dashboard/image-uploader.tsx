"use client";

import Image from "next/image";
import { useRef, useState, useEffect } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, GripVertical, AlertCircle } from "lucide-react";
import { compressImage } from "@/lib/compress-image";

export type ImageEntry = {
  /** For existing (already uploaded) images: the remote URL */
  url?: string;
  /** For new images that haven't been uploaded yet: the local File */
  file?: File;
  /** Local preview URL created from the File via URL.createObjectURL */
  preview?: string;
  alt_ar?: string;
  alt_en?: string;
};

interface ImageUploaderProps {
  /** Already-saved images (from the server / existing product) */
  existing?: { url: string; alt_ar?: string; alt_en?: string }[];
  /** Max number of images allowed (default 5) */
  max?: number;
  locale?: string;
  error?: string;
  onCountChange?: (count: number) => void;
}

/**
 * Renders a drag-to-reorder, one-by-one image uploader.
 *
 * Outputs two hidden inputs consumed by the server action:
 *   - `kept_images`  → JSON array of already-saved images to keep
 *   - `newImages[]`  → one <input type="file"> per newly selected image (File objects)
 */
export function ImageUploader({
  existing = [],
  max = 5,
  locale = "ar",
  error,
  onCountChange,
}: ImageUploaderProps) {
  const isAr = locale === "ar";

  const [items, setItems] = useState<ImageEntry[]>(() =>
    existing.map((e) => ({ url: e.url, alt_ar: e.alt_ar, alt_en: e.alt_en }))
  );

  useEffect(() => {
    onCountChange?.(items.length);
  }, [items.length, onCountChange]);

  // Keep refs for the actual <input type="file"> elements so FormData picks them up
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  /** True while selected photos are being downscaled. */
  const [compressing, setCompressing] = useState(false);

  // ─── helpers ───────────────────────────────────────────────────────────────

  const addImages = async (files: FileList | null) => {
    if (!files) return;
    const room = max - items.length;
    const toAdd = Array.from(files).slice(0, room);
    if (toAdd.length === 0) return;

    setCompressing(true);
    try {
      // Downscale before the files ever reach the form body — five untouched
      // phone photos exceed the Server Action request limit and the upload is
      // rejected before it starts.
      const prepared = await Promise.all(toAdd.map((f) => compressImage(f)));
      const newEntries: ImageEntry[] = prepared.map((f) => ({
        file: f,
        preview: URL.createObjectURL(f),
      }));
      setItems((prev) => [...prev, ...newEntries]);
    } finally {
      setCompressing(false);
    }
  };

  const remove = (idx: number) => {
    setItems((prev) => {
      const next = [...prev];
      const removed = next.splice(idx, 1)[0];
      if (removed.preview) URL.revokeObjectURL(removed.preview);
      return next;
    });
  };

  const move = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  // ─── derived values for the form ───────────────────────────────────────────

  const keptImages = items
    .filter((it) => it.url && !it.file)
    .map((it) => ({ url: it.url!, alt_ar: it.alt_ar, alt_en: it.alt_en }));

  const newItems = items.filter((it) => !!it.file);

  // ─── render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-3">
      {/* Hidden input for kept (already uploaded) images */}
      <input
        type="hidden"
        name="kept_images"
        value={JSON.stringify(keptImages)}
      />

      {/* One hidden file input per new image — FormData sees them as newImages[] */}
      {newItems.map((it, i) => (
        <input
          key={`new-${i}`}
          type="file"
          name="newImages"
          accept="image/*"
          className="hidden"
          ref={(el) => {
            fileInputRefs.current[i] = el;
            // Assign the actual File object via DataTransfer so the input carries it
            if (el && it.file) {
              const dt = new DataTransfer();
              dt.items.add(it.file);
              el.files = dt.files;
            }
          }}
          readOnly
        />
      ))}

      {/* Image grid */}
      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {items.map((item, idx) => {
            const src = item.preview ?? item.url ?? "";
            return (
              <div
                key={idx}
                className="group relative aspect-square overflow-hidden rounded-md border-2 border-brand-secondary/20 bg-brand-bg transition-all hover:border-brand-primary"
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="120px"
                  className="object-cover"
                  unoptimized={!!item.preview}
                />

                {/* Order badge */}
                <span className="absolute start-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-primary/80 font-mono text-xs font-bold text-white">
                  {idx + 1}
                </span>

                {/* New badge */}
                {item.file && (
                  <span className="absolute bottom-1 start-1 rounded bg-green-500/90 px-1 py-0.5 text-[10px] font-bold text-white">
                    {isAr ? "جديد" : "new"}
                  </span>
                )}

                {/* Overlay controls */}
                <div className="absolute inset-0 flex flex-col items-end justify-between p-1 opacity-0 transition-opacity group-hover:opacity-100">
                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    aria-label={isAr ? "حذف الصورة" : "Remove image"}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
                  >
                    <Trash2 size={11} />
                  </button>

                  {/* Move up / down */}
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                      aria-label={isAr ? "تحريك للأعلى" : "Move up"}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white shadow disabled:opacity-30"
                    >
                      <ChevronUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label={isAr ? "تحريك للأسفل" : "Move down"}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white shadow disabled:opacity-30"
                    >
                      <ChevronDown size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add button */}
      {items.length < max && (
        <div>
          <label
            className={`flex cursor-pointer items-center gap-2 self-start rounded-md border-2 border-dashed px-4 py-2.5 text-sm font-medium transition-colors ${
              error
                ? "border-red-400 bg-red-50/30 text-red-600 hover:border-red-500"
                : "border-brand-secondary/30 text-brand-secondary hover:border-brand-primary hover:text-brand-primary"
            }`}
            aria-label={isAr ? "إضافة صورة" : "Add image"}
          >
            <Plus size={16} />
            {compressing
              ? isAr
                ? "جاري تجهيز الصور…"
                : "Preparing images…"
              : isAr
                ? `إضافة صورة (${items.length}/${max})`
                : `Add image (${items.length}/${max})`}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files;
                // reset so same file can be re-added after removal
                e.target.value = "";
                void addImages(picked);
              }}
            />
          </label>
          {error && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
              <AlertCircle size={13} className="shrink-0" />
              {error}
            </p>
          )}
        </div>
      )}

      {items.length >= max && (
        <p className="text-xs text-brand-secondary/60">
          {isAr
            ? `✓ وصلت للحد الأقصى (${max} صور)`
            : `✓ Maximum reached (${max} images)`}
        </p>
      )}

      {/* Drag-to-reorder hint */}
      {items.length > 1 && (
        <p className="flex items-center gap-1 text-xs text-brand-text/40">
          <GripVertical size={12} />
          {isAr
            ? "اضغط على السهم فوق الصورة لتغيير الترتيب"
            : "Use arrows on each image to reorder"}
        </p>
      )}
    </div>
  );
}
