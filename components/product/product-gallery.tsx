"use client";

import { useState } from "react";
import { Play, Video as VideoIcon } from "lucide-react";
import { SafeImage } from "@/components/safe-image";

export function ProductGallery({
  images,
  videoUrl,
  alt,
  badge,
}: {
  images: { url: string; alt?: string }[];
  videoUrl?: string | null;
  alt: string;
  badge?: React.ReactNode;
}) {
  // activeIndex: 0..(images.length - 1) for images, or 'video'
  const [active, setActive] = useState<number | "video">(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  if (!images.length && !videoUrl) {
    return <div className="aspect-square rounded-sharp bg-brand-secondary/10" />;
  }

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  };

  const totalItems = images.length + (videoUrl ? 1 : 0);

  return (
    <div className="flex flex-col gap-3">
      {/* Main Display: Video or Image */}
      {active === "video" && videoUrl ? (
        <div className="relative aspect-square overflow-hidden rounded-sharp border border-brand-secondary/15 bg-black">
          <video
            src={videoUrl}
            controls
            autoPlay
            className="w-full h-full object-contain"
          />
        </div>
      ) : images.length > 0 ? (
        <div
          className="relative aspect-square cursor-zoom-in overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white"
          onMouseEnter={() => setZoom(true)}
          onMouseLeave={() => setZoom(false)}
          onMouseMove={onMove}
        >
          {badge && <div className="pointer-events-none absolute top-3 start-3 z-10">{badge}</div>}
          <SafeImage
            cldWidth={1200}
            src={images[typeof active === "number" ? active : 0]?.url}
            alt={images[typeof active === "number" ? active : 0]?.alt ?? alt}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            priority
            className="object-cover transition-transform duration-200"
            style={
              zoom
                ? { transform: "scale(1.9)", transformOrigin: `${pos.x}% ${pos.y}%` }
                : undefined
            }
          />
        </div>
      ) : null}

      {/* Thumbnails row */}
      {totalItems > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((im, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              className={`relative h-16 w-16 overflow-hidden rounded-sharp border transition-all ${
                active === i
                  ? "border-brand-primary ring-2 ring-brand-primary/20"
                  : "border-brand-secondary/15 hover:border-brand-secondary/40"
              }`}
            >
              <SafeImage
                cldWidth={200}
                src={im.url}
                alt=""
                fill
                sizes="64px"
                className="object-cover"
              />
            </button>
          ))}

          {/* Video thumbnail */}
          {videoUrl && (
            <button
              type="button"
              onClick={() => setActive("video")}
              className={`relative h-16 w-16 overflow-hidden rounded-sharp border bg-black/90 flex flex-col items-center justify-center text-white transition-all ${
                active === "video"
                  ? "border-brand-primary ring-2 ring-brand-primary/20"
                  : "border-brand-secondary/15 hover:border-brand-secondary/40"
              }`}
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-primary text-white">
                <Play size={13} className="fill-current translate-x-0.5" />
              </div>
              <span className="mt-1 text-[10px] font-bold tracking-tight">فيديو</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
