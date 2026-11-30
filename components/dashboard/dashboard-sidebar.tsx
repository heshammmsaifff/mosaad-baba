"use client";

import { useMarket, withMarket } from "@/components/market/market-provider";
import { MarketSwitch } from "@/components/market/market-switch";
import { useState } from "react";
import Link from "@/components/market/market-link";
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
  BadgeDollarSign,
  UserCheck,
  Share2,
  Megaphone,
  HeartHandshake,
  Users,
  Building2,
  Sparkles,
} from "lucide-react";
import { ActiveUsersBadge } from "@/components/dashboard/active-users-badge";
import type { Dictionary } from "@/i18n/dictionaries";
import type { UserRole } from "@/lib/auth";

export function DashboardSidebar({
  locale,
  dict,
  role,
}: {
  locale: string;
  dict: Dictionary["dashboard"];
  role: UserRole;
}) {
  const pathname = usePathname();
  const market = useMarket();
  const [open, setOpen] = useState(false);
  const base = withMarket(market, `/${locale}/dashboard`);

  const importersLabel =
    (dict as any).manageImporters ??
    (locale === "ar" ? "المستوردين" : "Importers");

  const myImporterOrdersLabel =
    (dict as any).myImporterOrders ??
    (locale === "ar" ? "طلبات التوريد والمستوردين" : "My Supply Orders");

  const heroLabel =
    (dict as any).manageHero ??
    (locale === "ar" ? "صور الواجهة (الهيرو)" : "Hero Slides");

  const sellerLinks = [
    { href: base, label: dict.statistics, Icon: LayoutDashboard, exact: true },
    { href: `${base}/products`, label: dict.manageProducts, Icon: Package, exact: false },
    { href: `${base}/sales`, label: dict.mySales, Icon: BadgeDollarSign, exact: false },
    { href: `${base}/my-importer-orders`, label: myImporterOrdersLabel, Icon: Building2, exact: false },
  ];

  const employeeLinks = [
    { href: base, label: dict.statistics, Icon: LayoutDashboard, exact: true },
    { href: `${base}/hero`, label: heroLabel, Icon: Sparkles, exact: false },
    { href: `${base}/manage-header`, label: dict.manageHeader, Icon: Megaphone, exact: false },
    { href: `${base}/orders`, label: dict.manageOrders, Icon: ShoppingBag, exact: false },
    { href: `${base}/products`, label: dict.manageProducts, Icon: Package, exact: false },
    { href: `${base}/importers`, label: importersLabel, Icon: Building2, exact: false },
  ];

  const adminLinks = [
    { href: base, label: dict.statistics, Icon: LayoutDashboard, exact: true },
    { href: `${base}/hero`, label: heroLabel, Icon: Sparkles, exact: false },
    { href: `${base}/orders`, label: dict.manageOrders, Icon: ShoppingBag, exact: false },
    { href: `${base}/contact-messages`, label: dict.contactMessages, Icon: Mail, exact: false },
    { href: `${base}/categories`, label: dict.manageCategories, Icon: Layers, exact: false },
    { href: `${base}/sub-categories`, label: dict.manageSubCategories, Icon: Tag, exact: false },
    { href: `${base}/products`, label: dict.manageProducts, Icon: Package, exact: false },
    { href: `${base}/importers`, label: importersLabel, Icon: Building2, exact: false },
    { href: `${base}/coupons`, label: dict.manageCoupons, Icon: Ticket, exact: false },
    { href: `${base}/reviews`, label: dict.manageReviews, Icon: MessageSquareText, exact: false },
    { href: `${base}/manage-header`, label: dict.manageHeader, Icon: Megaphone, exact: false },
    { href: `${base}/donations`, label: dict.manageDonations, Icon: HeartHandshake, exact: false },
    { href: `${base}/sellers`, label: dict.manageSellers, Icon: UserCheck, exact: false },
    { href: `${base}/accounts`, label: dict.manageAccounts, Icon: Users, exact: false },
    { href: `${base}/social`, label: dict.manageSocial, Icon: Share2, exact: false },
  ];

  const links =
    role === "seller"
      ? sellerLinks
      : role === "employee"
        ? employeeLinks
        : adminLinks;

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
            src="/logo-without-text.png"
            alt="Logo"
            width={50}
            height={50}
            className="object-cover border border-brand-secondary/10"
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
      {/* Staff manage both markets; sellers are pinned to their own. */}
      {role !== "seller" && (
        <div className="px-4 pb-3">
          <MarketSwitch locale={locale} path="/dashboard" className="w-full [&>a]:flex-1 [&>a]:justify-center" />
        </div>
      )}
      <div className={`pb-4 ${open ? "block" : "hidden"} md:block`}>
        {role === "admin" && <ActiveUsersBadge label={dict.activeNow} />}
        <div className="px-4">{nav}</div>
      </div>
    </aside>
  );
}
