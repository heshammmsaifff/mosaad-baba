"use client";

import Image from "next/image";
import Link from "next/link";
import { Instagram, Facebook, MapPin, Users } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";

export function SiteFooter({
  locale,
  dict,
}: {
  locale: string;
  dict: Dictionary;
}) {
  return (
    <footer className="w-full bg-white border-t border-brand-secondary/15 py-12 px-6 md:px-12 mt-auto">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-10">
        
        {/* Brand Column */}
        <div className="flex flex-col gap-4">
          <Link href={`/${locale}`} className="flex items-center gap-2 font-arabic text-xl font-bold text-brand-text">
            <Image
              src="/logo-without-text.png"
              alt="Logo"
              width={60}
              height={60}
              className="rounded-full object-cover"
            />
            <span>مسعد <span className="text-brand-primary">بابا</span></span>
          </Link>
          <p className="text-brand-text/60 text-xs leading-relaxed max-w-[240px]">
            {dict.footer.desc}
          </p>
        </div>

        {/* Collections Column */}
        <div className="flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-text">
            {dict.footer.collections}
          </h3>
          <ul className="flex flex-col gap-2.5 text-xs text-brand-text/70">
            <li>
              <Link href={`/${locale}/shop`} className="hover:text-brand-primary transition-colors">
                {dict.footer.allCollections}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/shop`} className="hover:text-brand-primary transition-colors">
                {dict.footer.categories}
              </Link>
            </li>
          </ul>
        </div>

        {/* Support Column */}
        <div className="flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-text">
            {dict.footer.support}
          </h3>
          <ul className="flex flex-col gap-2.5 text-xs text-brand-text/70">
            <li>
              <Link href={`/${locale}/about`} className="hover:text-brand-primary transition-colors">
                {dict.footer.about}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/faq`} className="hover:text-brand-primary transition-colors">
                {dict.footer.faq}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/policies`} className="hover:text-brand-primary transition-colors">
                {dict.footer.policies}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/contact`} className="hover:text-brand-primary transition-colors">
                {dict.footer.contactUs}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/track`} className="hover:text-brand-primary transition-colors">
                {dict.footer.trackOrder}
              </Link>
            </li>
            <li>
              <Link
                target="_blank"
                href="https://maps.google.com"
                className="hover:text-brand-primary transition-colors flex items-center gap-1.5"
              >
                <MapPin size={14} />
                {dict.footer.ourLocation}
              </Link>
            </li>
          </ul>
        </div>

        {/* Follow Us Column */}
        <div className="flex flex-col gap-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-brand-text">
            {dict.footer.followUs}
          </h3>
          <div className="flex gap-4 items-center text-brand-text/70">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-primary transition-colors"
              title="Instagram"
            >
              <Instagram size={20} />
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-primary transition-colors"
              title="Facebook"
            >
              <Facebook size={20} />
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-brand-primary transition-colors"
              title="Facebook Group"
            >
              <Users size={20} />
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto mt-12 pt-6 border-t border-brand-secondary/10 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] text-brand-text/55">
        <p className="uppercase tracking-widest font-bold">
          © {new Date().getFullYear()} {dict.footer.rights}
        </p>
      </div>
    </footer>
  );
}
