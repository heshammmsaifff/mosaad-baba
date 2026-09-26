"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";
import { cldOptimize, isCloudinaryUrl } from "@/lib/cloudinary-url";

/** Shown whenever an image is missing or fails to load. */
export const IMAGE_FALLBACK = "https://placehold.co/400";

type SafeImageProps = Omit<ImageProps, "src"> & {
  src?: string | null;
  /**
   * Largest width this image is ever rendered at, in CSS pixels. Cloudinary
   * resizes on delivery to match, so the browser never downloads more pixels
   * than the layout can use. Omit it and only format + quality are optimised.
   */
  cldWidth?: number;
};

/**
 * next/image wrapper that falls back to a placeholder image (instead of the
 * bare alt text) when `src` is empty or the image fails to load. Forwards all
 * other Image props (`fill`, `sizes`, `className`, `priority`, …).
 *
 * Cloudinary sources are served straight from the CDN (`unoptimized`) with
 * delivery transformations in the URL, so they never consume Vercel's image
 * optimisation quota or origin bandwidth.
 */
export function SafeImage({ src, alt, cldWidth, ...props }: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  // Reset the error flag when the src changes (e.g. gallery thumbnail switch).
  useEffect(() => setErrored(false), [src]);

  const useFallback = errored || !src;
  const rawSrc = useFallback ? IMAGE_FALLBACK : src!;

  const isExternalCdn =
    typeof rawSrc === "string" &&
    (isCloudinaryUrl(rawSrc) ||
      rawSrc.includes("images.unsplash.com") ||
      rawSrc.includes("placehold.co"));

  const finalSrc =
    typeof rawSrc === "string" && isCloudinaryUrl(rawSrc)
      ? cldOptimize(rawSrc, { width: cldWidth })
      : rawSrc;

  return (
    <Image
      {...props}
      src={finalSrc}
      alt={alt}
      onError={() => setErrored(true)}
      // CDN and fallback images are served directly (no Vercel transformation quota used).
      unoptimized={useFallback || isExternalCdn || props.unoptimized}
    />
  );
}
