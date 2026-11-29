import { SafeImage } from "@/components/safe-image";
import { getAllCategories } from "@/lib/catalog";
import { deleteCategory } from "@/lib/catalog-actions";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { CategoryFormModal } from "@/components/dashboard/category-form-modal";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { requireAdminPage } from "@/lib/auth";
import { toMarket } from "@/lib/market";

export default async function CategoriesAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);
  const categories = await getAllCategories(market);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageCategories}
        </h1>
        <CategoryFormModal locale={locale} dict={dict.dashboard} />
      </div>

      {categories.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.noCategories}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-4 py-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15">
                <SafeImage
              cldWidth={200} src={c.image_url} alt="" fill sizes="56px" className="object-cover" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-brand-text">
                  {locale === "ar" ? c.name_ar : c.name_en}
                </p>
                <p className="font-mono text-xs text-brand-text/50" dir="ltr">
                  {c.slug}
                </p>
              </div>
              {c.show_on_home && (
                <span className="rounded-sharp bg-brand-alert/25 px-2 py-0.5 text-xs text-brand-secondary">
                  {dict.dashboard.fields.showOnHome}
                </span>
              )}
              <CategoryFormModal locale={locale} dict={dict.dashboard} category={c} />
              <DeleteButton
                id={c.id}
                locale={locale}
                kind="category"
                action={deleteCategory}
                dict={dict.dashboard.deleteDialog}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
