"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowLeft, TrendingUp, Layers } from "lucide-react";
import { SafeImage } from "@/components/safe-image";
import {
  searchCatalog,
  type SearchResults,
} from "@/lib/search-actions";

export type SearchOverlayDict = {
  placeholder: string;
  popular: string;
  products: string;
  categories: string;
  viewAll: string;
  noResults: string;
  close: string;
  popularTerms: string[];
};

const EMPTY: SearchResults = { products: [], categories: [] };

export function SearchOverlay({
  open,
  onClose,
  locale,
  currency,
  dict,
}: {
  open: boolean;
  onClose: () => void;
  locale: string;
  currency: string;
  dict: SearchOverlayDict;
}) {
  const router = useRouter();
  const isAr = locale === "ar";
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [searched, setSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [, startTransition] = useTransition();

  // Focus the input when the panel opens; reset state when it closes.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
    setQuery("");
    setResults(EMPTY);
    setSearched(false);
    setActiveIndex(-1);
  }, [open]);

  // Lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Debounced live search (~350ms).
  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults(EMPTY);
      setSearched(false);
      setActiveIndex(-1);
      return;
    }
    const t = setTimeout(() => {
      startTransition(async () => {
        const r = await searchCatalog(q);
        setResults(r);
        setSearched(true);
        setActiveIndex(-1);
      });
    }, 350);
    return () => clearTimeout(t);
  }, [query, open]);

  const goTo = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  const submitAll = useCallback(() => {
    const q = query.trim();
    if (q) goTo(`/${locale}/shop?search=${encodeURIComponent(q)}`);
  }, [query, goTo, locale]);

  // Flat list of navigable options for arrow-key navigation.
  const options = useMemo(() => {
    const opts: { href: string }[] = [];
    for (const p of results.products) opts.push({ href: `/${locale}/product/${p.slug}` });
    for (const c of results.categories)
      opts.push({
        href:
          c.kind === "category"
            ? `/${locale}/shop?category=${c.slug}`
            : `/${locale}/shop?subcategory=${c.slug}`,
      });
    return opts;
  }, [results, locale]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (options.length ? (i + 1) % options.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        options.length ? (i <= 0 ? options.length - 1 : i - 1) : -1,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && options[activeIndex]) goTo(options[activeIndex].href);
      else submitAll();
    }
  };

  if (!open) return null;

  const hasQuery = query.trim().length >= 2;
  const hasResults = results.products.length > 0 || results.categories.length > 0;
  let optIdx = -1;

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true">
      {/* Backdrop — click outside closes */}
      <div
        className="absolute inset-0 bg-brand-text/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        className="absolute inset-x-0 top-0 flex h-full flex-col bg-brand-bg shadow-xl md:h-auto md:max-h-[85vh] animate-in slide-in-from-top duration-200"
        onKeyDown={onKeyDown}
      >
        {/* Input row */}
        <div className="border-b border-brand-secondary/15 bg-white">
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-5 py-4 md:py-6">
            <Search size={22} className="shrink-0 text-brand-primary" strokeWidth={1.75} />
            <input
              ref={inputRef}
              type="search"
              role="combobox"
              aria-expanded={hasResults}
              aria-controls="mb-search-results"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.placeholder}
              className="w-full bg-transparent font-arabic text-lg text-brand-text outline-none placeholder:text-brand-text/35 md:text-2xl"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.close}
              className="shrink-0 rounded-sharp p-1 text-brand-text/60 transition-colors hover:bg-brand-secondary/10 hover:text-brand-primary"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Results / popular searches */}
        <div id="mb-search-results" className="flex-1 overflow-y-auto md:flex-none">
          <div className="mx-auto max-w-4xl px-5 py-6">
            {!hasQuery ? (
              <div>
                <h3 className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-brand-secondary">
                  <TrendingUp size={14} />
                  {dict.popular}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {dict.popularTerms.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="rounded-sharp border border-brand-secondary/25 bg-white px-4 py-2 text-sm text-brand-text transition-colors hover:border-brand-primary hover:text-brand-primary"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            ) : !hasResults ? (
              searched && (
                <p className="py-10 text-center text-brand-text/60">{dict.noResults}</p>
              )
            ) : (
              <div className="grid gap-8 md:grid-cols-3">
                {/* Products */}
                {results.products.length > 0 && (
                  <div className="md:col-span-2">
                    <h3 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-brand-secondary">
                      {dict.products}
                    </h3>
                    <ul className="flex flex-col">
                      {results.products.map((p) => {
                        optIdx += 1;
                        const idx = optIdx;
                        const name = isAr ? p.name_ar : p.name_en;
                        const img = p.images?.[0];
                        return (
                          <li key={p.id}>
                            <button
                              type="button"
                              onClick={() => goTo(`/${locale}/product/${p.slug}`)}
                              onMouseEnter={() => setActiveIndex(idx)}
                              className={`flex w-full items-center gap-4 rounded-sharp px-2 py-2.5 text-start transition-colors ${
                                activeIndex === idx
                                  ? "bg-brand-primary/10"
                                  : "hover:bg-brand-secondary/5"
                              }`}
                            >
                              <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white">
                                <SafeImage
              cldWidth={200}
                                  src={img?.url}
                                  alt={(isAr ? img?.alt_ar : img?.alt_en) ?? name}
                                  fill
                                  sizes="56px"
                                  className="object-cover"
                                />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="line-clamp-1 text-sm font-medium text-brand-text">
                                  {name}
                                </span>
                                <span className="mt-0.5 flex items-baseline gap-2">
                                  <span className="text-sm font-bold text-brand-primary">
                                    {Number(p.price).toLocaleString()} {currency}
                                  </span>
                                  {p.compare_at_price != null && Number(p.compare_at_price) > Number(p.price) && (
                                    <span className="text-xs text-brand-text/40 line-through">
                                      {Number(p.compare_at_price).toLocaleString()} {currency}
                                    </span>
                                  )}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Categories */}
                {results.categories.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-brand-secondary">
                      {dict.categories}
                    </h3>
                    <ul className="flex flex-col gap-1">
                      {results.categories.map((c) => {
                        optIdx += 1;
                        const idx = optIdx;
                        const href =
                          c.kind === "category"
                            ? `/${locale}/shop?category=${c.slug}`
                            : `/${locale}/shop?subcategory=${c.slug}`;
                        return (
                          <li key={`${c.kind}-${c.id}`}>
                            <button
                              type="button"
                              onClick={() => goTo(href)}
                              onMouseEnter={() => setActiveIndex(idx)}
                              className={`flex w-full items-center gap-2 rounded-sharp px-2 py-2 text-start text-sm transition-colors ${
                                activeIndex === idx
                                  ? "bg-brand-primary/10 text-brand-primary"
                                  : "text-brand-text hover:bg-brand-secondary/5"
                              }`}
                            >
                              <Layers size={15} className="shrink-0 text-brand-secondary" />
                              {isAr ? c.name_ar : c.name_en}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* View all results */}
            {hasQuery && hasResults && (
              <button
                type="button"
                onClick={submitAll}
                className="mt-6 inline-flex items-center gap-2 rounded-sharp bg-brand-secondary px-5 py-2.5 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-primary"
              >
                {dict.viewAll}
                <ArrowLeft size={16} className="ltr:rotate-180" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
