import Link from "@/components/market/market-link";
import { ChevronLeft } from "lucide-react";

export type Crumb = { label: string; href?: string };

/** Breadcrumb trail; last item is the current page. RTL-aware separator. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-brand-text/55">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="transition-colors hover:text-brand-primary"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "font-medium text-brand-text" : undefined}
                >
                  {item.label}
                </span>
              )}
              {!last && (
                <ChevronLeft
                  size={13}
                  className="text-brand-text/30 ltr:rotate-180"
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
