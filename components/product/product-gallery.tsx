"use client";

import { useState } from "react";
import { SafeImage } from "@/components/safe-image";

export function ProductGallery({
  images,
  alt,
}: {
  images: { url: string; alt?: string }[];
  alt: string;
}) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 });

  if (!images.length) {
    return <div className="aspect-square rounded-sharp bg-brand-secondary/10" />;
  }

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        className="relative aspect-square cursor-zoom-in overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={onMove}
      >
        <SafeImage
          src={images[active].url}
          alt={images[active].alt ?? alt}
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

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((im, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              className={`relative h-16 w-16 overflow-hidden rounded-sharp border ${
                i === active ? "border-brand-primary" : "border-brand-secondary/15"
              }`}
            >
              <SafeImage src={im.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
