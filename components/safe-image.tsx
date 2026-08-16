"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";

/** Shown whenever an image is missing or fails to load. */
export const IMAGE_FALLBACK = "https://placehold.co/400";

type SafeImageProps = Omit<ImageProps, "src"> & { src?: string | null };

/**
 * next/image wrapper that falls back to a placeholder image (instead of the
 * bare alt text) when `src` is empty or the image fails to load. Forwards all
 * other Image props (`fill`, `sizes`, `className`, `priority`, …).
 */
export function SafeImage({ src, alt, ...props }: SafeImageProps) {
  const [errored, setErrored] = useState(false);

  // Reset the error flag when the src changes (e.g. gallery thumbnail switch).
  useEffect(() => setErrored(false), [src]);

  const useFallback = errored || !src;
  const finalSrc = useFallback ? IMAGE_FALLBACK : src!;

  const isExternalCdn =
    typeof finalSrc === "string" &&
    (finalSrc.includes("res.cloudinary.com") ||
      finalSrc.includes("images.unsplash.com") ||
      finalSrc.includes("placehold.co"));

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
