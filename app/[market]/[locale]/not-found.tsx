"use client";

import Link from "@/components/market/market-link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Home, Store } from "lucide-react";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

/**
 * Branded 404. not-found.tsx receives no params, so the locale is derived
 * from the URL on the client and the matching dictionary picked statically.
 */
export default function NotFound() {
  const pathname = usePathname() ?? "/ar";
  const locale = pathname.startsWith("/en") ? "en" : "ar";
  const t = (locale === "en" ? en : ar).notFound;

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-brand-bg px-5 text-center text-brand-text">
      <Link href={`/${locale}`} className="mb-10">
        <Image
          src="/logo-without-text.png"
          alt="Mosaad Baba"
          width={72}
          height={72}
          className="rounded-full object-cover"
        />
      </Link>

      <span className="font-mono text-7xl font-bold tracking-[0.2em] text-brand-primary sm:text-8xl">
        {t.code}
      </span>
      <span className="mt-4 block h-1 w-16 bg-brand-alert" />

      <h1 className="mt-6 font-arabic text-3xl font-bold sm:text-4xl">{t.title}</h1>
      <p className="mt-4 max-w-md leading-relaxed text-brand-text/60">{t.body}</p>

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 rounded-sharp bg-brand-primary px-6 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-primary/90"
        >
          <Home size={18} />
          {t.home}
        </Link>
        <Link
          href={`/${locale}/shop`}
          className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
        >
          <Store size={18} />
          {t.shop}
        </Link>
      </div>
    </main>
  );
}
