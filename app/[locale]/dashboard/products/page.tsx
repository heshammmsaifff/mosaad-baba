import Image from "next/image";
import { getAllCategories, getAllProducts, getAllSubCategories } from "@/lib/catalog";
import { deleteProduct } from "@/lib/catalog-actions";
import { getSessionUser } from "@/lib/auth";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { ProductFormModal } from "@/components/dashboard/product-form-modal";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";

export default async function ProductsAdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);
  const user = await getSessionUser();
  const isSeller = user?.role === "seller";

  const [products, categories, subcategories] = await Promise.all([
    getAllProducts(isSeller ? user!.id : undefined),
    getAllCategories(),
    getAllSubCategories(),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {isSeller ? dict.dashboard.myProducts : dict.dashboard.manageProducts}
        </h1>
        <ProductFormModal
          locale={locale}
          dict={dict.dashboard}
          categories={categories}
          subcategories={subcategories}
          canFeature={!isSeller}
        />
      </div>

      {products.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.noProducts}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
          {products.map((p) => (
            <li key={p.id} className="flex items-center gap-4 py-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15">
                {p.images?.[0]?.url && (
                  <Image src={p.images[0].url} alt="" fill sizes="56px" className="object-cover" />
                )}
              </div>
              <div className="flex-1">
                <p className="font-medium text-brand-text">
                  {locale === "ar" ? p.name_ar : p.name_en}
                </p>
                <p className="text-sm text-brand-primary">
                  {Number(p.price).toLocaleString()} {dict.product.currency}
                </p>
                {/* Admin sees who owns each listing (never shown on the storefront) */}
                {!isSeller && p.seller_id && (
                  <p className="mt-0.5 font-mono text-[11px] text-brand-secondary">
                    {dict.dashboard.sellerLabel}: {p.seller_name ?? "—"}
                  </p>
                )}
              </div>
              {!p.is_active && (
                <span className="rounded-sharp bg-brand-text/10 px-2 py-0.5 text-xs text-brand-text/60">
                  {dict.dashboard.fields.active}: {dict.dashboard.no}
                </span>
              )}
              {p.is_featured && (
                <span className="rounded-sharp bg-brand-alert/25 px-2 py-0.5 text-xs text-brand-secondary">
                  ★
                </span>
              )}
              <ProductFormModal
                locale={locale}
                dict={dict.dashboard}
                categories={categories}
                subcategories={subcategories}
                product={p}
                canFeature={!isSeller}
              />
              <DeleteButton
                id={p.id}
                locale={locale}
                kind="product"
                action={deleteProduct}
                dict={dict.dashboard.deleteDialog}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
