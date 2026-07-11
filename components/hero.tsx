import Image from "next/image";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";

export type HeroDict = {
  kicker: string;
  brandLine1: string;
  brandLine2: string;
  tagline: string;
  shop: string;
  more: string;
};

type HeroImage = { url: string; alt: string };

/**
 * TEMP hard-coded hero images. Swap these for real product photos, or wire back
 * to Cloudinary via `getHeroImages()` in `lib/cloudinary.ts` (kept for later).
 * Max 4 — arranged into the architectural mosaic below.
 */
const HERO_IMAGES: HeroImage[] = [
  {
    url: "/hero3.jpg",
    alt: "home",
  },
  {
    url: "/hero4.jpg",
    alt: "home",
  },
  {
    url: "/hero7.jpg",
    alt: "home",
  },
  {
    url: "/hero6.jpg",
    alt: "home",
  },
];

/**
 * Hero — an asymmetric, architectural / isometric composition matching the
 * sharp-edged "Mosaad Baba" brand. Copy on one side, up to 4 images as a
 * constructed offset mosaic on the other.
 */
export function Hero({ dict, locale }: { dict: HeroDict; locale: string }) {
  return (
    <section className="relative w-full overflow-hidden bg-brand-bg text-brand-text">
      <IsoBackdrop />
      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-5 py-16 lg:grid-cols-12 lg:gap-8 lg:py-24">
        <HeroCopy dict={dict} locale={locale} className="lg:col-span-5" />
        <div className="lg:col-span-7">
          <Mosaic images={HERO_IMAGES} />
        </div>
      </div>
    </section>
  );
}

function HeroCopy({
  dict,
  locale,
  className,
}: {
  dict: HeroDict;
  locale: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-center gap-3">
        <span className="h-3 w-3 shrink-0 bg-brand-alert" />
        <span className="font-mono text-xs uppercase tracking-[0.25em] text-brand-secondary">
          {dict.kicker}
        </span>
      </div>

      <h1 className="mt-6 font-arabic text-6xl font-bold leading-[0.95] tracking-tight text-brand-text sm:text-7xl">
        {dict.brandLine1}
        <br />
        <span className="text-brand-primary">{dict.brandLine2}</span>
      </h1>

      <p className="mt-6 max-w-md text-lg leading-relaxed text-brand-text/70">
        {dict.tagline}
      </p>

      <div className="mt-9 flex flex-wrap items-center gap-4">
        <Link
          href={`/${locale}/shop`}
          className="group inline-flex items-center gap-2 rounded-sharp bg-brand-primary px-8 py-4 text-base font-semibold text-brand-bg shadow-sm transition-colors hover:bg-brand-secondary"
        >
          {dict.shop}
          <ArrowUpLeft
            size={18}
            className="transition-transform group-hover:-translate-y-0.5 ltr:rotate-90 ltr:group-hover:translate-x-0.5 ltr:group-hover:translate-y-0"
          />
        </Link>
        <Link
          href={`/${locale}/about`}
          className="inline-flex items-center rounded-sharp border border-brand-secondary px-7 py-4 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
        >
          {dict.more}
        </Link>
      </div>
    </div>
  );
}

const SLOTS = [
  "col-start-3 col-span-4 row-start-1 row-span-4",
  "col-start-1 col-span-2 row-start-1 row-span-3",
  "col-start-1 col-span-3 row-start-4 row-span-3",
  "col-start-4 col-span-3 row-start-5 row-span-2",
] as const;

const ACCENTS = [
  "border-brand-primary",
  "border-brand-secondary",
  "border-brand-alert",
  "border-brand-secondary",
] as const;

function Mosaic({ images }: { images: HeroImage[] }) {
  return (
    <div className="relative h-[440px] w-full sm:h-[520px] lg:h-[600px]">
      {/* isometric depth frame */}
      <span
        aria-hidden
        className="absolute -right-3 -top-3 hidden h-full w-full border border-brand-alert/40 lg:block"
      />

      <div className="grid h-full w-full grid-cols-6 grid-rows-6 gap-3">
        {images.slice(0, 4).map((image, i) => (
          <Tile
            key={image.url}
            className={SLOTS[i]}
            accent={ACCENTS[i]}
            index={i + 1}
            image={image}
          />
        ))}
      </div>
    </div>
  );
}

function Tile({
  className,
  accent,
  index,
  image,
}: {
  className: string;
  accent: string;
  index: number;
  image: HeroImage;
}) {
  // const label = String(index).padStart(2, "0");
  return (
    <div
      className={`group relative overflow-hidden rounded-sharp border ${accent} ${className}`}
    >
      <Image
        src={image.url}
        alt={image.alt}
        fill
        sizes="(max-width: 1024px) 60vw, 40vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
        priority={index === 1}
      />
      {/* <span className="absolute start-0 top-0 bg-brand-text/85 px-2 py-1 font-mono text-[11px] text-brand-bg">
        {label}
      </span> */}
    </div>
  );
}

/** Subtle isometric line grid behind the whole hero. */
function IsoBackdrop() {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full text-brand-secondary opacity-[0.06]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="iso" width="56" height="56" patternUnits="userSpaceOnUse">
          <path
            d="M0 28 L28 0 L56 28 L28 56 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#iso)" />
    </svg>
  );
}
