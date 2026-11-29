import { SafeImage } from "@/components/safe-image";
import { Gift } from "lucide-react";
import {
  getAllCategories,
  getAdminProductsPage,
  getAllSubCategories,
  countCuratedProducts,
} from "@/lib/catalog";
import { deleteProduct } from "@/lib/catalog-actions";
import { getSessionUser } from "@/lib/auth";
import { getApprovedSellersForFilter } from "@/lib/sellers";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { ProductFormModal } from "@/components/dashboard/product-form-modal";
import { ProductTaxonomyProvider } from "@/components/dashboard/product-taxonomy-context";
import { ProductFilterBar } from "@/components/dashboard/product-filter-bar";
import { ProductSearchBar } from "@/components/dashboard/product-search-bar";
import { ProductsPagination } from "@/components/dashboard/products-pagination";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function ProductsAdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ market: string; locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const sp = await searchParams;
  const dict = await getDictionary(locale, market);
  const user = await getSessionUser();
  const isSeller = user?.role === "seller";
  const isAdmin = user?.role === "admin";
  const isEmp = user?.role === "employee";

  // Determine the product filter
  const ownerFilter = typeof sp.owner === "string" ? sp.owner : "all";
  let productFilter:
    string | { sellerId?: string; storeOnly?: boolean } | undefined;

  if (isSeller) {
    productFilter = user!.id;
  } else if (isEmp) {
    productFilter = { storeOnly: true };
  } else if (ownerFilter === "store") {
    productFilter = { storeOnly: true };
  } else if (ownerFilter && ownerFilter !== "all") {
    productFilter = { sellerId: ownerFilter };
  }

  const search = typeof sp.q === "string" ? sp.q : "";
  const categoryParam = typeof sp.category === "string" ? sp.category : undefined;
  const pageParam = Number(typeof sp.page === "string" ? sp.page : "1");
  const page =
    Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;

  const [productPage, categories, subcategories, sellers, curated] =
    await Promise.all([
      getAdminProductsPage({
        market,
        filter: productFilter,
        search,
        category: categoryParam,
        page,
      }),
      getAllCategories(market),
      getAllSubCategories(market),
      isAdmin ? getApprovedSellersForFilter(market) : Promise.resolve([]),
      countCuratedProducts(market),
    ]);
  const { products, totalCount, totalPages } = productPage;
  const categoryMap = new Map(
    categories.map((c) => [c.id, locale === "ar" ? c.name_ar : c.name_en]),
  );

  return (
    <ProductTaxonomyProvider
      categories={categories}
      subcategories={subcategories}
      featuredCount={curated.featured}
      bestSellerCount={curated.bestSellers}
    >
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="mb-8 flex items-center justify-between gap-4">
          <h1 className="font-arabic text-3xl font-bold text-brand-text">
            {isSeller
              ? dict.dashboard.myProducts
              : dict.dashboard.manageProducts}
          </h1>
          <ProductFormModal
            locale={locale}
            dict={dict.dashboard}
            canFeature={!isSeller}
            isSeller={isSeller}
          />
        </div>

        {/* ── Search ────────────────────────────────────────────── */}
        <ProductSearchBar
          locale={locale}
          initialQuery={search}
          resultCount={totalCount}
        />

        {/* ── Filter bar ───────────────────────────────────────── */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ProductFilterBar
            locale={locale}
            categories={categories}
            currentCategory={categoryParam}
            sellers={sellers}
            currentOwner={ownerFilter}
            isAdmin={isAdmin}
          />
          <span className="text-xs font-medium text-brand-text/50">
            {totalCount} {locale === "ar" ? "منتج" : "products"}
          </span>
        </div>

        {products.length === 0 ? (
          <p className="py-8 text-brand-text/60">
            {search
              ? locale === "ar"
                ? `لا توجد منتجات مطابقة لـ «${search}».`
                : `No products match “${search}”.`
              : categoryParam
                ? locale === "ar"
                  ? "لا توجد منتجات في هذا القسم."
                  : "No products in this category."
                : dict.dashboard.noProducts}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
            {products.map((p) => (
              <li key={p.id} className="flex items-center gap-4 py-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/15">
                  <SafeImage
                    cldWidth={160}
                    src={p.images?.[0]?.url}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-brand-text">
                      {locale === "ar" ? p.name_ar : p.name_en}
                    </p>
                    {p.category_id && categoryMap.has(p.category_id) && (
                      <span className="rounded-sharp bg-brand-secondary/10 px-2 py-0.5 text-[11px] text-brand-text/70">
                        {categoryMap.get(p.category_id)}
                      </span>
                    )}
                    {p.is_b2g1 && (
                      <span className="inline-flex items-center gap-1 rounded-sharp border border-emerald-500/30 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <Gift size={12} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                        {locale === "ar" ? "2 + 1 هدية" : "2+1 Free"}
                      </span>
                    )}
                  </div>
                  {p.seller_id != null && p.seller_price != null ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                      <span className="text-brand-text/60">
                        {locale === "ar" ? "سعر التاجر" : "Seller"}:{" "}
                        {Number(p.seller_price).toLocaleString()}{" "}
                        {dict.product.currency}
                      </span>
                      <span className="text-brand-alert">
                        {locale === "ar" ? "عمولة" : "Comm."}:{" "}
                        {(
                          Number(p.price) - Number(p.seller_price)
                        ).toLocaleString()}{" "}
                        {dict.product.currency}
                      </span>
                      <span className="font-semibold text-brand-primary">
                        {locale === "ar" ? "السعر النهائي" : "Final"}:{" "}
                        {Number(p.price).toLocaleString()}{" "}
                        {dict.product.currency}
                      </span>
                    </div>
                  ) : (
                    <p className="text-sm text-brand-primary">
                      {Number(p.price).toLocaleString()} {dict.product.currency}
                    </p>
                  )}
                  {!isSeller && !isEmp && p.seller_id && (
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
                {p.is_b2g1 && (
                  <span
                    title={locale === "ar" ? "عرض 2 والتالت هدية مفعّل" : "Buy 2 Get 1 Free offer active"}
                    className="inline-flex items-center gap-1 rounded-sharp border border-emerald-600/30 bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  >
                    <Gift size={13} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span>{locale === "ar" ? "2 + 1 هدية" : "2+1 Free"}</span>
                  </span>
                )}
                <ProductFormModal
                  locale={locale}
                  dict={dict.dashboard}
                  product={p}
                  canFeature={!isSeller}
                  isSeller={isSeller}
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

        <ProductsPagination
          locale={locale}
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
        />
      </div>
    </ProductTaxonomyProvider>
  );
}
