import { Suspense } from "react";
import Link from "@/components/market/market-link";
import { Mail, Phone, MapPin, Clock, Store, MessageCircle } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { ContactForm } from "@/components/contact-form";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { SocialIcon, PLATFORM_LABELS } from "@/components/social/social-icon";
import { getDictionary } from "@/i18n/dictionaries";
import { getVisibleSocialLinksCached } from "@/lib/cached";
import { socialHref } from "@/lib/social-types";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import type { Metadata } from "next";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; content refreshes on-demand via cache tags

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  return {
    title: dict.contact.title,
    description: dict.contact.subtitle,
    alternates: localeAlternates("/contact", locale, market),
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const [dict, socialLinks] = await Promise.all([
    getDictionary(locale, market),
    getVisibleSocialLinksCached(),
  ]);
  const other = locale === "ar" ? "en" : "ar";

  const phoneLink = socialLinks.find((l) => l.platform === "phone");
  const whatsappLink = socialLinks.find((l) => l.platform === "whatsapp");
  const emailLink = socialLinks.find((l) => l.platform === "email");
  const socialChannels = socialLinks.filter(
    (l) => !["phone", "email", "whatsapp"].includes(l.platform),
  );

  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} dict={dict.auth} />
    </Suspense>
  );

  return (
    <main className="flex min-h-screen w-full flex-col bg-brand-bg text-brand-text">
      <SiteNav locale={locale} other={other} authSlot={authSlot} dict={dict} />

      <div className="mx-auto w-full max-w-6xl px-5 py-16 flex-grow">
        <div className="text-center mb-12">
          <h1 className="font-arabic text-4xl font-bold text-brand-text sm:text-5xl">
            {dict.contact.title}
          </h1>
          <p className="mt-4 text-brand-text/60 max-w-lg mx-auto">
            {dict.contact.subtitle}
          </p>
        </div>

        <div className="grid gap-12 lg:grid-cols-12 items-start">
          {/* Info Details column */}
          <div className="lg:col-span-5 flex flex-col gap-6 bg-white p-8 border border-brand-secondary/15 rounded-sharp shadow-sm">
            <h2 className="font-arabic text-xl font-bold text-brand-text mb-2">
              {locale === "ar" ? "معلومات التواصل والمعرض" : "Contact & Showroom Info"}
            </h2>

            

            {/* Phone */}
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                <Phone size={20} />
              </span>
              <div>
                <h4 className="font-bold text-sm">
                  {locale === "ar" ? "الهاتف" : "Phone"}
                </h4>
                {phoneLink?.value ? (
                  <a
                    href={`tel:${phoneLink.value.replace(/[^\d+]/g, "")}`}
                    className="mt-1 block text-xs font-mono text-brand-text/75 hover:text-brand-primary transition-colors"
                    dir="ltr"
                  >
                    {phoneLink.value}
                  </a>
                ) : (
                  <p
                    className="mt-1 text-xs font-mono text-brand-text/75"
                    dir="ltr"
                  >
                    +20 109 214 1964
                  </p>
                )}
              </div>
            </div>

            {/* WhatsApp */}
            {whatsappLink?.value && (
              <div className="flex items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-[#25D366]/15 text-[#25D366]">
                  <MessageCircle size={20} />
                </span>
                <div>
                  <h4 className="font-bold text-sm">
                    {locale === "ar" ? "واتساب" : "WhatsApp"}
                  </h4>
                  <a
                    href={socialHref(whatsappLink)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-xs font-mono text-[#25D366] hover:underline"
                    dir="ltr"
                  >
                    {whatsappLink.value}
                  </a>
                </div>
              </div>
            )}

            {/* Email */}
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                <Mail size={20} />
              </span>
              <div>
                <h4 className="font-bold text-sm">
                  {locale === "ar" ? "البريد الإلكتروني" : "Email"}
                </h4>
                {emailLink?.value ? (
                  <a
                    href={`mailto:${emailLink.value.trim()}`}
                    className="mt-1 block text-xs text-brand-text/75 hover:text-brand-primary transition-colors"
                  >
                    {emailLink.value}
                  </a>
                ) : (
                  <p className="mt-1 text-xs text-brand-text/75">
                    info@mosaad-baba.com
                  </p>
                )}
              </div>
            </div>

            {/* Working Hours */}
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sharp bg-brand-secondary/10 text-brand-secondary">
                <Clock size={20} />
              </span>
              <div>
                <h4 className="font-bold text-sm">
                  {locale === "ar" ? "مواعيد العمل" : "Working Hours"}
                </h4>
                <p className="mt-1 text-xs text-brand-text/75 leading-relaxed">
                  {locale === "ar"
                    ? "يومياً من الساعة 10:00 صباحاً حتى 10:00 مساءً"
                    : "Daily from 10:00 AM to 10:00 PM"}
                </p>
              </div>
            </div>

            {/* Social channels if any */}
            {socialChannels.length > 0 && (
              <div className="mt-4 pt-4 border-t border-brand-secondary/15">
                <h4 className="font-bold text-sm text-brand-text mb-3">
                  {locale === "ar" ? "تابعنا على منصات التواصل" : "Follow Us"}
                </h4>
                <div className="flex flex-wrap gap-2.5">
                  {socialChannels.map((channel) => (
                    <a
                      key={channel.id}
                      href={socialHref(channel)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary/20 bg-brand-bg px-3 py-1.5 text-xs text-brand-text transition-colors hover:border-brand-primary hover:text-brand-primary"
                    >
                      <SocialIcon platform={channel.platform} size={16} />
                      <span>{PLATFORM_LABELS[channel.platform]}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Form column */}
          <div className="lg:col-span-7 bg-white p-8 border border-brand-secondary/15 rounded-sharp shadow-sm">
            <ContactForm locale={locale} dict={dict.contact} />
          </div>
        </div>

        {/* Join as a seller CTA */}
        <div className="mt-12 flex flex-col items-center gap-4 rounded-sharp bg-brand-secondary px-8 py-10 text-center text-brand-bg sm:flex-row sm:justify-between sm:text-start">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sharp bg-brand-bg/10">
              <Store size={24} />
            </span>
            <div>
              <h2 className="font-arabic text-xl font-bold">
                {dict.contact.sellerCtaTitle}
              </h2>
              <p className="mt-1 text-sm text-brand-bg/75">
                {dict.contact.sellerCtaBody}
              </p>
            </div>
          </div>
          <Link
            href={`/${locale}/auth/seller-sign-up`}
            className="shrink-0 rounded-sharp bg-brand-primary px-7 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-primary/90"
          >
            {dict.contact.sellerCtaButton}
          </Link>
        </div>
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
