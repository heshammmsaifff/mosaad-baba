"use client";

import Image from "next/image";
import { useRef, useState, useEffect } from "react";
import { Plus, Trash2, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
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

  const addImages = async (files: File[]) => {
    const room = max - items.length;
    const toAdd = files.slice(0, room);
    if (toAdd.length === 0) return;

    setCompressing(true);
    try {
      // Downscale before the files ever reach the form body — five untouched
      // phone photos exceed the Server Action request limit and the upload is
      // rejected before it starts.
      //
      // One at a time: decoding a 12MP photo takes ~48MB of memory, and doing
      // five at once was enough to crash the tab on a mid-range phone, losing
      // everything typed into the form.
      const prepared: File[] = [];
      for (const f of toAdd) prepared.push(await compressImage(f));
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

  // Tells the server where each image sits in the final list. Without it, new
  // uploads were always appended after the saved ones, so moving a new photo to
  // the front (making it the main image) was silently undone on save.
  let keptCursor = 0;
  let newCursor = 0;
  const imageOrder = items.map((it) =>
    it.file ? `n:${newCursor++}` : `k:${keptCursor++}`,
  );

  // ─── render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-3">
      {/* Hidden input for kept (already uploaded) images */}
      <input
        type="hidden"
        name="kept_images"
        value={JSON.stringify(keptImages)}
      />
      <input type="hidden" name="image_order" value={JSON.stringify(imageOrder)} />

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
            // Assign the actual File object via DataTransfer so the input carries it.
            // Guarded: a throw inside a ref callback takes the whole form down.
            if (el && it.file) {
              try {
                const dt = new DataTransfer();
                dt.items.add(it.file);
                el.files = dt.files;
              } catch {
                /* unsupported browser — the image is skipped, the form survives */
              }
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

                {/* Top row: position (+ "new") on the start side, delete on the end side */}
                <div className="pointer-events-none absolute inset-x-1 top-1 flex items-start justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <span
                      className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 font-mono text-xs font-bold text-white ${
                        idx === 0 ? "bg-brand-primary" : "bg-black/60"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    {item.file && (
                      <span className="rounded bg-green-600/90 px-1 py-0.5 text-[10px] font-bold text-white">
                        {isAr ? "جديد" : "new"}
                      </span>
                    )}
                  </div>
                </div>

                {/*
                  Controls. They used to be opacity-0 until :hover, and phones
                  have no hover — so on mobile there was no way to delete or
                  reorder a photo, and a product already at 5 photos could not
                  have any of them replaced. Now they are always visible on
                  touch screens and only fade in on hover where a pointer exists.
                */}
                <div className="absolute inset-0 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100">
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    aria-label={isAr ? "حذف الصورة" : "Remove image"}
                    className="absolute end-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white shadow-md active:scale-95"
                  >
                    <Trash2 size={15} />
                  </button>

                  {items.length > 1 && (
                    <div className="absolute inset-x-1 bottom-1 flex items-center justify-between">
                      {/* Earlier in the order (start side) */}
                      <button
                        type="button"
                        onClick={() => move(idx, -1)}
                        disabled={idx === 0}
                        aria-label={isAr ? "تقديم الصورة" : "Move earlier"}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white shadow-md active:scale-95 disabled:invisible"
                      >
                        {isAr ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
                      </button>
                      {/* Later in the order (end side) */}
                      <button
                        type="button"
                        onClick={() => move(idx, 1)}
                        disabled={idx === items.length - 1}
                        aria-label={isAr ? "تأخير الصورة" : "Move later"}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white shadow-md active:scale-95 disabled:invisible"
                      >
                        {isAr ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
                      </button>
                    </div>
                  )}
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
                // Copy the files OUT first. FileList is live: clearing the input
                // empties the very list we just read, and doing that before
                // addImages() looked at it silently dropped every picked photo —
                // no new image could be added to any product.
                const picked = e.target.files ? Array.from(e.target.files) : [];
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

      {items.length > 1 && (
        <p className="text-xs text-brand-text/50">
          {isAr
            ? "الصورة رقم 1 هي الصورة الرئيسية. استخدم الأسهم لتغيير الترتيب."
            : "Photo 1 is the main image. Use the arrows to reorder."}
        </p>
      )}
    </div>
  );
}
