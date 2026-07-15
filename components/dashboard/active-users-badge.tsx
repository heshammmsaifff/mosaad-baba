"use client";

import { useEffect, useState } from "react";
import { getActiveUserCount } from "@/lib/presence-actions";

/** Live count of visitors active on the site right now (admin sidebar). */
export function ActiveUsersBadge({ label }: { label: string }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const n = await getActiveUserCount();
      if (alive) setCount(n);
    };
    load();
    const timer = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="mx-4 mb-2 flex items-center gap-2 rounded-sharp border border-brand-secondary/15 bg-brand-secondary/5 px-3 py-2">
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500 opacity-70" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-500" />
      </span>
      <span className="text-xs text-brand-text/70">{label}</span>
      <span className="ms-auto font-mono text-sm font-bold text-brand-text">
        {count ?? "…"}
      </span>
    </div>
  );
}
