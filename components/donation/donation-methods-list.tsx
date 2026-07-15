"use client";

import { useState } from "react";
import { Wallet, Copy, Check, Smartphone } from "lucide-react";
import type { DonationMethod } from "@/lib/donation";

export type DonationMethodsDict = {
  walletsTitle: string;
  instapayTitle: string;
  copy: string;
  copied: string;
};

export function DonationMethodsList({
  methods,
  dict,
}: {
  methods: DonationMethod[];
  dict: DonationMethodsDict;
}) {
  const wallets = methods.filter((m) => m.kind === "wallet");
  const instapay = methods.filter((m) => m.kind === "instapay");

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {wallets.length > 0 && (
        <Group title={dict.walletsTitle} Icon={Wallet}>
          {wallets.map((m) => (
            <MethodRow key={m.id} method={m} dict={dict} />
          ))}
        </Group>
      )}
      {instapay.length > 0 && (
        <Group title={dict.instapayTitle} Icon={Smartphone}>
          {instapay.map((m) => (
            <MethodRow key={m.id} method={m} dict={dict} />
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({
  title,
  Icon,
  children,
}: {
  title: string;
  Icon: typeof Wallet;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-sharp border border-brand-secondary/15 bg-white p-6">
      <h3 className="mb-4 flex items-center gap-2 font-arabic text-lg font-bold text-brand-text">
        <span className="flex h-9 w-9 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
          <Icon size={18} />
        </span>
        {title}
      </h3>
      <ul className="flex flex-col gap-2.5">{children}</ul>
    </div>
  );
}

function MethodRow({
  method,
  dict,
}: {
  method: DonationMethod;
  dict: DonationMethodsDict;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(method.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked — user can still read/select the value
    }
  };

  return (
    <li className="flex items-center justify-between gap-3 rounded-sharp border border-brand-secondary/15 bg-brand-bg px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs text-brand-text/60">{method.label}</p>
        <p className="truncate font-mono text-sm font-bold text-brand-text" dir="ltr">
          {method.value}
        </p>
      </div>
      <button
        type="button"
        onClick={copy}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-sharp border px-3 py-1.5 text-xs font-semibold transition-colors ${
          copied
            ? "border-green-300 bg-green-50 text-green-700"
            : "border-brand-secondary/25 text-brand-secondary hover:border-brand-primary hover:text-brand-primary"
        }`}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        {copied ? dict.copied : dict.copy}
      </button>
    </li>
  );
}
