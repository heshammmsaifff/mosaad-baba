/**
 * Shown while the products page streams in. Without it, clicking "إدارة
 * المنتجات" left staff staring at the previous screen with no feedback.
 */
export default function LoadingProducts() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="h-9 w-56 rounded-sharp bg-brand-secondary/10" />
        <div className="h-10 w-36 rounded-sharp bg-brand-secondary/10" />
      </div>

      <div className="mb-4 h-11 w-full rounded-sharp bg-brand-secondary/10" />

      <div className="mb-6 flex gap-2">
        <div className="h-8 w-28 rounded-sharp bg-brand-secondary/10" />
        <div className="h-8 w-36 rounded-sharp bg-brand-secondary/10" />
        <div className="h-8 w-32 rounded-sharp bg-brand-secondary/10" />
      </div>

      <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
        {Array.from({ length: 8 }).map((_, i) => (
          <li key={i} className="flex items-center gap-4 py-3">
            <div className="h-14 w-14 shrink-0 rounded-sharp bg-brand-secondary/10" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded bg-brand-secondary/10" />
              <div className="h-3 w-24 rounded bg-brand-secondary/10" />
            </div>
            <div className="h-5 w-5 rounded bg-brand-secondary/10" />
            <div className="h-5 w-5 rounded bg-brand-secondary/10" />
          </li>
        ))}
      </ul>
    </div>
  );
}
