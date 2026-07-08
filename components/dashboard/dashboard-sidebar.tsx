"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  Tag,
  ShoppingBag,
  Mail,
  Store,
  Menu,
  X,
  Ticket,
  MessageSquareText,
} from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";

export function DashboardSidebar({
  locale,
  dict,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const base = `/${locale}/dashboard`;

  const links = [
    { href: base, label: dict.statistics, Icon: LayoutDashboard, exact: true },
    { href: `${base}/orders`, label: dict.manageOrders, Icon: ShoppingBag, exact: false },
    { href: `${base}/contact-messages`, label: dict.contactMessages, Icon: Mail, exact: false },
    { href: `${base}/categories`, label: dict.manageCategories, Icon: Layers, exact: false },
    { href: `${base}/sub-categories`, label: dict.manageSubCategories, Icon: Tag, exact: false },
    { href: `${base}/products`, label: dict.manageProducts, Icon: Package, exact: false },
    { href: `${base}/coupons`, label: dict.manageCoupons, Icon: Ticket, exact: false },
    { href: `${base}/reviews`, label: dict.manageReviews, Icon: MessageSquareText, exact: false },
  ];

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const nav = (
    <nav className="flex flex-col gap-1">
      {links.map(({ href, label, Icon, exact }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          className={`flex items-center gap-3 rounded-sharp px-3 py-2.5 text-sm font-medium transition-colors ${
            isActive(href, exact)
              ? "bg-brand-primary text-brand-bg"
              : "text-brand-text hover:bg-brand-secondary/10"
          }`}
        >
          <Icon size={18} />
          {label}
        </Link>
      ))}
      <Link
        href={`/${locale}`}
        className="mt-2 flex items-center gap-3 rounded-sharp px-3 py-2.5 text-sm text-brand-secondary transition-colors hover:bg-brand-secondary/10"
      >
        <Store size={18} />
        {dict.store}
      </Link>
    </nav>
  );

  return (
    <aside className="w-full shrink-0 border-b border-brand-secondary/15 bg-white md:w-60 md:border-b-0 md:border-e">
      <div className="flex items-center justify-between p-4">
        <Link href={base} className="flex items-center gap-2 font-arabic text-lg font-bold text-brand-text">
          <Image
            src="/logo-withput-text.jpeg"
            alt="Logo"
            width={28}
            height={28}
            className="rounded-full object-cover border border-brand-secondary/10"
          />
          <span>مسعد <span className="text-brand-primary">بابا</span></span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          className="text-brand-text md:hidden"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <div className={`px-4 pb-4 ${open ? "block" : "hidden"} md:block`}>{nav}</div>
    </aside>
  );
}
