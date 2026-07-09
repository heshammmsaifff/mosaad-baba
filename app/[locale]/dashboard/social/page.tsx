import { getAllSocialLinks } from "@/lib/social";
import { requireAdminPage } from "@/lib/auth";
import { SocialLinksManager } from "@/components/dashboard/social-links-manager";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";

/** Admin-only: manage the site's social/contact channels. */
export default async function SocialAdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale);
  const links = await getAllSocialLinks();

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <h1 className="font-arabic text-3xl font-bold text-brand-text">
        {dict.dashboard.manageSocial}
      </h1>
      <p className="mt-2 mb-8 text-sm text-brand-text/60">
        {dict.dashboard.social.subtitle}
      </p>
      <SocialLinksManager locale={locale} links={links} dict={dict.dashboard} />
    </div>
  );
}
