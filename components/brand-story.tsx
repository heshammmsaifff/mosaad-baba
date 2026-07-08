import { Check } from "lucide-react";

export type BrandDict = {
  brandTitle: string;
  brandBody: string;
  brandPoint1: string;
  brandPoint2: string;
  brandPoint3: string;
};

export function BrandStory({ dict }: { dict: BrandDict }) {
  const points = [dict.brandPoint1, dict.brandPoint2, dict.brandPoint3];

  return (
    <section id="about" className="w-full bg-brand-secondary text-brand-bg">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="font-arabic text-3xl font-bold sm:text-4xl">
            {dict.brandTitle}
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-brand-bg/80">
            {dict.brandBody}
          </p>
        </div>
        <ul className="flex flex-col gap-4">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sharp bg-brand-alert text-brand-secondary">
                <Check size={18} strokeWidth={2.5} />
              </span>
              <span className="text-lg">{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
