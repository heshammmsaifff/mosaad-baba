/**
 * Cloudinary delivery-URL helper (client-safe — no server-only import).
 *
 * Uploads are stored untransformed and were being served byte-for-byte to every
 * visitor: 2.5MB PNGs behind 56px category icons, ~60MB of images on the home
 * page. Cloudinary can format-convert, compress and resize on delivery, so the
 * fix is entirely in the URL — no re-uploading, and it applies to every image
 * already in the library.
 *
 *   f_auto   → WebP/AVIF when the browser supports it
 *   q_auto   → quality chosen per image
 *   w_<n>    → never send more pixels than the layout can show
 *   dpr_auto → a sharper variant on retina screens
 *   c_limit  → only ever scales DOWN, so nothing is cropped or upscaled
 */

const CLOUDINARY_HOST = "res.cloudinary.com";

/** Already-transformed URLs are left alone. */
const HAS_TRANSFORM =
  /\/upload\/(?:[a-z]{1,3}_[^/]+)(?:,[a-z]{1,3}_[^/]+)*\//;

export function isCloudinaryUrl(url: string): boolean {
  return url.includes(CLOUDINARY_HOST) && url.includes("/upload/");
}

export type CldOptions = {
  /** Largest width the layout will ever render, in CSS pixels. */
  width?: number;
  /** Set false for logos/transparent art that must stay lossless-ish. */
  dprAuto?: boolean;
};

/**
 * Returns `url` with delivery transformations applied. Non-Cloudinary URLs,
 * SVGs and URLs that already carry a transformation are returned untouched.
 */
export function cldOptimize(url: string, { width, dprAuto = true }: CldOptions = {}): string {
  if (!url || !isCloudinaryUrl(url)) return url;
  if (url.endsWith(".svg")) return url;
  if (HAS_TRANSFORM.test(url)) return url;

  const parts = ["f_auto", "q_auto"];
  if (width && Number.isFinite(width) && width > 0) {
    parts.push(`w_${Math.round(width)}`, "c_limit");
    // dpr_auto multiplies w_, so only meaningful alongside an explicit width.
    if (dprAuto) parts.push("dpr_auto");
  }

  return url.replace("/upload/", `/upload/${parts.join(",")}/`);
}
