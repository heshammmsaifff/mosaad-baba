export function SectionHeading({ title, sub }: { title: string; sub?: string }) {
  return (
    <div>
      {sub && (
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 bg-brand-alert" />
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand-secondary">
            {sub}
          </span>
        </div>
      )}
      <h2 className="mt-2 font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
        {title}
      </h2>
    </div>
  );
}
