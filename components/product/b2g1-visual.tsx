import { Check, Gift, Plus } from "lucide-react";
import { SafeImage } from "@/components/safe-image";

/** Shows the offer as a picture: two paid pieces plus a free third one. */
export function B2G1Visual({
  image,
  name,
  price,
  currency,
  isAr,
}: {
  image?: string;
  name: string;
  price: number;
  currency: string;
  isAr: boolean;
}) {
  const piece = (free: boolean) => (
    <div
      className={`relative aspect-square min-w-0 flex-1 overflow-hidden rounded-sharp ${
        free ? "border-2 border-emerald-600" : "border border-emerald-500/30"
      }`}
    >
      <SafeImage cldWidth={240} src={image} alt={name} fill sizes="120px" className="object-cover" />
      <span
        className={`absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 py-1 text-[11px] font-bold text-white ${
          free ? "bg-emerald-600" : "bg-brand-text/70"
        }`}
      >
        {free && <Gift size={12} className="shrink-0" />}
        {free ? (isAr ? "هدية" : "Free") : `${price.toLocaleString()} ${currency}`}
      </span>
    </div>
  );

  return (
    <section className="rounded-sharp border-2 border-emerald-500/40 bg-emerald-500/5 p-4">
      <h2 className="flex items-center gap-2 font-bold text-emerald-950">
        <Gift size={20} className="shrink-0 text-emerald-600" />
        {isAr ? "اشتري 2 والتالتة هدية" : "Buy 2, get the 3rd free"}
      </h2>

      <div className="mt-3 flex items-center gap-2">
        {piece(false)}
        <Plus size={16} className="shrink-0 text-emerald-700" />
        {piece(false)}
        <Plus size={16} className="shrink-0 text-emerald-700" />
        {piece(true)}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-900">
        <Check size={16} className="shrink-0" />
        {isAr
          ? `3 قطع بسعر ${(price * 2).toLocaleString()} ${currency} بدل ${(price * 3).toLocaleString()} ${currency}`
          : `3 pieces for ${(price * 2).toLocaleString()} ${currency} instead of ${(price * 3).toLocaleString()} ${currency}`}
      </p>
      <p className="mt-1 text-xs text-emerald-900">
        {isAr
          ? "ممكن تختار مقاس ولون مختلف لكل قطعة، والخصم بيتطبق تلقائياً في السلة."
          : "Mix sizes and colors freely. The discount applies automatically in your cart."}
      </p>
    </section>
  );
}
