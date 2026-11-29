import { SafeImage } from "@/components/safe-image";
import { getAllHeaders } from "@/lib/catalog";
import { deleteHeader } from "@/lib/catalog-actions";
import { requireStaffPage } from "@/lib/auth";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { HeaderFormModal } from "@/components/dashboard/header-form-modal";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function ManageHeaderPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireStaffPage(locale);
  const dict = await getDictionary(locale, market);
  const headers = await getAllHeaders(market);
  const isAr = locale === "ar";

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageHeader}
        </h1>
        <HeaderFormModal locale={locale} dict={dict.dashboard} />
      </div>
      <p className="mb-8 text-sm text-brand-text/60">{dict.dashboard.headerFields.pageNote}</p>

      {headers.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.noHeaders}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {headers.map((h) => {
            const title = (isAr ? h.title_ar : h.title_en) ?? "—";
            return (
              <li
                key={h.id}
                className="flex items-center gap-4 rounded-sharp border border-brand-secondary/15 bg-white p-3"
              >
                <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15">
                  <SafeImage
              cldWidth={400} src={h.image_url} alt="" fill sizes="112px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-brand-text">{title}</p>
                  {h.link && (
                    <p className="truncate font-mono text-[11px] text-brand-secondary" dir="ltr">
                      {h.link}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-sharp px-2 py-0.5 text-xs font-semibold ${
                    h.is_active
                      ? "bg-green-500/10 text-green-700"
                      : "bg-brand-text/10 text-brand-text/50"
                  }`}
                >
                  {h.is_active
                    ? dict.dashboard.headerFields.activeBadge
                    : dict.dashboard.headerFields.hiddenBadge}
                </span>
                <HeaderFormModal locale={locale} dict={dict.dashboard} header={h} />
                <DeleteButton
                  id={h.id}
                  locale={locale}
                  kind="generic"
                  action={deleteHeader}
                  dict={dict.dashboard.deleteDialog}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
