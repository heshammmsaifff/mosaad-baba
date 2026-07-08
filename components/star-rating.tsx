import { Star } from "lucide-react";

/**
 * Read-only star display with fractional fill. dir="ltr" keeps the fill
 * direction consistent in both locales.
 */
export function StarRating({
  value,
  count,
  size = 14,
  className = "",
}: {
  value: number;
  count?: number;
  size?: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(5, value)) * 20;

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span dir="ltr" className="relative inline-block leading-none">
        <span className="flex gap-0.5 text-brand-secondary/25">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} size={size} fill="currentColor" strokeWidth={0} />
          ))}
        </span>
        <span
          className="absolute inset-y-0 start-0 flex gap-0.5 overflow-hidden text-brand-alert"
          style={{ width: `${pct}%` }}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} size={size} fill="currentColor" strokeWidth={0} className="shrink-0" />
          ))}
        </span>
      </span>
      {typeof count === "number" && (
        <span className="font-mono text-xs text-brand-text/50">({count})</span>
      )}
    </span>
  );
}
