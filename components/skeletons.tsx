/** Loading skeletons for async sections — brand-toned shimmer blocks. */

function Box({ className = "" }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-sharp bg-brand-secondary/10 ${className}`}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-sharp border border-brand-secondary/15 bg-white">
      <Box className="aspect-square w-full rounded-none" />
      <div className="flex flex-col gap-2.5 p-4">
        <Box className="h-4 w-3/4" />
        <Box className="h-4 w-1/3" />
        <Box className="h-9 w-full" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 8,
  cols = "grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4",
}: {
  count?: number;
  cols?: string;
}) {
  return (
    <div className={`grid ${cols}`}>
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Section wrapper matching FeaturedProducts / CategoryGrid layout. */
export function HomeSectionSkeleton({ count = 8 }: { count?: number }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16">
      <Box className="h-8 w-56" />
      <Box className="mt-3 h-4 w-40" />
      <div className="mt-8">
        <ProductGridSkeleton count={count} />
      </div>
    </section>
  );
}
