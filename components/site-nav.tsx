"use client";

import { useState, Suspense } from "react";
import Link from "@/components/market/market-link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { Menu, X, ShoppingBag, Search, Heart, HeartHandshake, Building2 } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { useUserRole } from "@/components/auth/user-role-provider";
import { SearchOverlay } from "@/components/search-overlay";
import { MarketSwitch } from "@/components/market/market-switch";
import type { Dictionary } from "@/i18n/dictionaries";

export function SiteNav({
  locale,
  other,
  authSlot,
  dict,
}: {
  locale: string;
  other: string;
  authSlot: React.ReactNode;
  dict: Dictionary;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { canViewImporters } = useUserRole();

  const importersLabel =
    (dict as any).nav?.importers ??
    (locale === "ar" ? "المستوردين" : "Importers");

  return (
    <nav className="w-full border-b border-brand-secondary/15 bg-brand-bg/90 backdrop-blur-sm sticky top-0 z-50">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        {/* Logo */}
        <Link
          href={`/${locale}`}
          className="flex shrink-0 items-center gap-2 whitespace-nowrap font-arabic text-lg font-bold text-brand-text"
          onClick={() => {
            setMenuOpen(false);
            setSearchOpen(false);
          }}
        >
          <Image
            src="/logo-without-text.png"
            alt="Logo"
            width={50}
            height={50}
            style={{ width: "auto", height: "auto" }}
            className="rounded-full object-cover"
          />
          <span>
            مسعد <span className="text-brand-primary">بابا</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden min-w-0 items-center gap-4 xl:flex xl:gap-5">
          <Link
            href={`/${locale}`}
            className="whitespace-nowrap text-sm font-medium text-brand-text hover:text-brand-primary transition-colors"
          >
            {dict.nav.home}
          </Link>
          <Link
            href={`/${locale}/shop`}
            className="whitespace-nowrap text-sm font-medium text-brand-text hover:text-brand-primary transition-colors"
          >
            {dict.nav.shop}
          </Link>
          <Link
            href={`/${locale}/contact`}
            className="whitespace-nowrap text-sm font-medium text-brand-text hover:text-brand-primary transition-colors"
          >
            {dict.nav.contact}
          </Link>
          <Link
            href={`/${locale}/faq`}
            className="whitespace-nowrap text-sm font-medium text-brand-text hover:text-brand-primary transition-colors"
          >
            {dict.nav.faq}
          </Link>
          <Link
            href={`/${locale}/donate`}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sharp bg-brand-primary/10 px-3 py-1.5 text-sm font-semibold text-brand-primary transition-colors hover:bg-brand-primary hover:text-brand-bg"
          >
            <HeartHandshake size={15} />
            {dict.donation.nav}
          </Link>
          {canViewImporters && (
            <Link
              href={`/${locale}/importers`}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sharp bg-brand-secondary/10 px-3 py-1.5 text-sm font-semibold text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
            >
              <Building2 size={15} />
              {importersLabel}
            </Link>
          )}
        </div>

        {/* Search, Cart, Auth, Lang Toggle */}
        <div className="hidden shrink-0 items-center gap-4 xl:flex">
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true);
              setMenuOpen(false);
            }}
            aria-label={dict.nav.search}
            className="text-brand-text hover:text-brand-primary transition-colors"
          >
            <Search size={20} strokeWidth={1.75} />
          </button>

          <Suspense
            fallback={
              <span className="font-mono text-xs uppercase tracking-widest text-brand-secondary/40">
                {other}
              </span>
            }
          >
            <DynamicLangToggle other={other} />
          </Suspense>
          <MarketSwitch locale={locale} compact />
          <WishlistNavButton locale={locale} label={dict.nav.wishlist} />
          <CartButton />
          {authSlot}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-4 xl:hidden">
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true);
              setMenuOpen(false);
            }}
            aria-label={dict.nav.search}
            className="text-brand-text hover:text-brand-primary transition-colors"
          >
            <Search size={20} strokeWidth={1.75} />
          </button>

          <WishlistNavButton locale={locale} label={dict.nav.wishlist} />
          <CartButton />

          <button
            type="button"
            onClick={() => {
              setMenuOpen((v) => !v);
              setSearchOpen(false);
            }}
            aria-label="Menu"
            aria-expanded={menuOpen}
            className="text-brand-text hover:text-brand-primary transition-colors"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Full-width search overlay */}
      <SearchOverlay
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        locale={locale}
        currency={dict.product.currency}
        dict={dict.search}
      />

      {/* Mobile Menu dropdown: always mounted so it can slide open and closed
          (grid 0fr→1fr animates to the content's real height). */}
      <div
        inert={!menuOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none xl:hidden ${
          menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
        <div className="border-t border-brand-secondary/15 px-5 py-4 bg-brand-bg">
          <div className="flex flex-col items-start gap-4">
            <Link
              href={`/${locale}`}
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-brand-text hover:text-brand-primary"
            >
              {dict.nav.home}
            </Link>
            <Link
              href={`/${locale}/shop`}
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-brand-text hover:text-brand-primary"
            >
              {dict.nav.shop}
            </Link>
            <Link
              href={`/${locale}/contact`}
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-brand-text hover:text-brand-primary"
            >
              {dict.nav.contact}
            </Link>
            <Link
              href={`/${locale}/faq`}
              onClick={() => setMenuOpen(false)}
              className="text-sm font-medium text-brand-text hover:text-brand-primary"
            >
              {dict.nav.faq}
            </Link>
            <Link
              href={`/${locale}/donate`}
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-primary/10 px-3 py-1.5 text-sm font-semibold text-brand-primary"
            >
              <HeartHandshake size={15} />
              {dict.donation.nav}
            </Link>
            {canViewImporters && (
              <Link
                href={`/${locale}/importers`}
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-secondary/10 px-3 py-1.5 text-sm font-semibold text-brand-secondary"
              >
                <Building2 size={15} />
                {importersLabel}
              </Link>
            )}
            <hr className="w-full border-brand-secondary/10" />
            {authSlot}
            <Suspense
              fallback={
                <span className="font-mono text-xs uppercase tracking-widest text-brand-secondary/40">
                  {other}
                </span>
              }
            >
              <DynamicLangToggle
                other={other}
                onNavigate={() => setMenuOpen(false)}
              />
            </Suspense>
            <MarketSwitch locale={locale} onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
        </div>
      </div>
    </nav>
  );
}

function DynamicLangToggle({
  other,
  onNavigate,
}: {
  other: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const targetPath =
    pathname.replace(/^(\/sa)?\/(ar|en)/, `$1/${other}`) + (qs ? `?${qs}` : "");

  return (
    <Link
      href={targetPath}
      onClick={onNavigate}
      className="font-mono text-xs uppercase tracking-widest text-brand-secondary hover:text-brand-primary"
    >
      {other}
    </Link>
  );
}

function WishlistNavButton({
  locale,
  label,
}: {
  locale: string;
  label: string;
}) {
  const { count } = useWishlist();
  return (
    <Link
      href={`/${locale}/wishlist`}
      aria-label={label}
      className="relative inline-flex items-center justify-center text-brand-text transition-colors hover:text-brand-primary"
    >
      <Heart size={20} strokeWidth={1.75} />
      {count > 0 && (
        <span className="absolute -end-2 -top-2 min-w-[18px] rounded-sharp bg-brand-secondary px-1 text-center text-[10px] font-bold leading-[18px] text-brand-bg">
          {count}
        </span>
      )}
    </Link>
  );
}

function CartButton() {
  const { count, open } = useCart();
  return (
    <button
      type="button"
      onClick={open}
      aria-label="Cart"
      className="relative inline-flex items-center justify-center text-brand-text transition-colors hover:text-brand-primary"
    >
      <ShoppingBag size={20} strokeWidth={1.75} />
      {count > 0 && (
        <span className="absolute -end-2 -top-2 min-w-[18px] rounded-sharp bg-brand-primary px-1 text-center text-[10px] font-bold leading-[18px] text-brand-bg">
          {count}
        </span>
      )}
    </button>
  );
}
