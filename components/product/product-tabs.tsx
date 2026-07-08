"use client";

import { useState } from "react";

export type TabsDict = {
  tabDescription: string;
  tabShipping: string;
  tabDetails: string;
};

export function ProductTabs({
  description,
  shippingText,
  details,
  dict,
}: {
  description: string | null;
  shippingText: string;
  details: { label: string; value: string }[];
  dict: TabsDict;
}) {
  const tabs = [
    { key: "desc", label: dict.tabDescription },
    { key: "ship", label: dict.tabShipping },
    { key: "details", label: dict.tabDetails },
  ] as const;
  const [active, setActive] = useState<(typeof tabs)[number]["key"]>("desc");

  return (
    <div>
      <div className="flex gap-1 border-b border-brand-secondary/15">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActive(t.key)}
            className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              active === t.key
                ? "border-brand-primary text-brand-primary"
                : "border-transparent text-brand-text/60 hover:text-brand-text"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="py-6 leading-relaxed text-brand-text/80">
        {active === "desc" && (
          <p className="whitespace-pre-line">{description || "—"}</p>
        )}
        {active === "ship" && <p>{shippingText}</p>}
        {active === "details" && (
          <ul className="flex flex-col gap-2">
            {details.map((d) => (
              <li key={d.label} className="flex gap-3">
                <span className="w-32 shrink-0 text-brand-text/50">{d.label}</span>
                <span className="font-medium text-brand-text">{d.value}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
