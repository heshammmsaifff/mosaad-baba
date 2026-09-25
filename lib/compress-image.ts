/**
 * Browser-side image downscaling for the dashboard uploader.
 *
 * Product images are posted to a Server Action as part of the form body, and
 * the hosting platform caps that body well below the 10MB configured in
 * next.config. Five photos straight off a phone camera (4–8MB each) blow past
 * the cap, and the request is rejected before the action ever runs — which is
 * what staff experienced as "the account stopped letting me upload anything",
 * seemingly at random depending on the photos.
 *
 * Shrinking to a sensible storefront size first keeps a five-image product well
 * inside the limit, and Cloudinary receives an image that is still larger than
 * anything the site renders.
 */

/** Longest edge kept, in pixels. The storefront never renders larger than this. */
const MAX_EDGE = 1600;

/** JPEG/WebP quality for the re-encode. */
const QUALITY = 0.82;

/** Files at or below this are passed through untouched. */
const SKIP_BELOW_BYTES = 400 * 1024;

function loadBitmap(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("decode failed"));
    };
    img.src = url;
  });
}

/**
 * Returns a downscaled copy, or the original file when it is already small,
 * is not a raster image, or anything goes wrong — never throws, because a
 * failed optimisation must not block the upload.
 */
export async function compressImage(file: File): Promise<File> {
  try {
    if (typeof document === "undefined") return file;
    if (!file.type.startsWith("image/")) return file;
    // GIFs may be animated and SVGs are vector — re-encoding would damage both.
    if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
    if (file.size <= SKIP_BELOW_BYTES) return file;

    const img = await loadBitmap(file);
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) return file;

    const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // PNGs with transparency stay PNG-ish via WebP; everything else goes JPEG.
    const outType = file.type === "image/png" ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outType, QUALITY),
    );
    if (!blob || blob.size >= file.size) return file;

    const ext = outType === "image/webp" ? "webp" : "jpg";
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${base}.${ext}`, {
      type: outType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}
