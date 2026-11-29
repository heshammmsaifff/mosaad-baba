import { getAllSubCategories, getAllCategories } from "@/lib/catalog";
import { deleteSubCategory } from "@/lib/catalog-actions";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { SubCategoryFormModal } from "@/components/dashboard/subcategory-form-modal";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { requireAdminPage } from "@/lib/auth";
import { toMarket } from "@/lib/market";

export default async function SubCategoriesAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);
  const subcategories = await getAllSubCategories(market);
  const categories = await getAllCategories(market);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageSubCategories}
        </h1>
        <SubCategoryFormModal locale={locale} dict={dict.dashboard} categories={categories} />
      </div>

      {subcategories.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.noCategories}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
          {subcategories.map((sub) => (
            <li key={sub.id} className="flex items-center gap-4 py-4">
              <div className="flex-1">
                <p className="font-medium text-brand-text">
                  {locale === "ar" ? sub.name_ar : sub.name_en}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="rounded-sharp bg-brand-secondary/10 px-2 py-0.5 text-xs text-brand-secondary">
                    {locale === "ar" ? sub.category_name_ar : sub.category_name_en}
                  </span>
                  <span className="font-mono text-xs text-brand-text/40" dir="ltr">
                    /{sub.slug}
                  </span>
                </div>
              </div>
              
              <SubCategoryFormModal
                locale={locale}
                dict={dict.dashboard}
                categories={categories}
                subcategory={sub}
              />
              
              <DeleteButton
                id={sub.id}
                locale={locale}
                kind="category"
                action={deleteSubCategory}
                dict={dict.dashboard.deleteDialog}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
