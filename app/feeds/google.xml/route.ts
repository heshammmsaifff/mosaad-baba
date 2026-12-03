import { createAnonClient } from "@/lib/supabase/anon";
import { SITE_URL } from "@/lib/seo";

/**
 * Google Merchant Center product feed (Google Shopping RSS 2.0) for the
 * Egyptian store: https://mosaadbaba.com/feeds/google.xml
 * Rebuilt at most once an hour, so Merchant Center can fetch it on a schedule.
 */
export const revalidate = 3600;

const BRAND = "مسعد بابا";
const PAGE = 1000;

type Row = {
  id: string;
  slug: string;
  name_ar: string;
  description_ar: string | null;
  price: number | string;
  compare_at_price: number | string | null;
  stock: number | null;
  images: { url: string }[] | null;
  mb_categories: { name_ar: string } | null;
};

const xml = (v: string) =>
  v
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/** Plain text for the description: no markup, collapsed whitespace, Google's 5000 limit. */
const plain = (v: string) =>
  v
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5000);

const money = (n: number) => `${n.toFixed(2)} EGP`;

async function activeProducts(): Promise<Row[]> {
  const supabase = createAnonClient();
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("mb_products")
      .select("id, slug, name_ar, description_ar, price, compare_at_price, stock, images, mb_categories(name_ar)")
      .eq("market", "eg")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .range(from, from + PAGE - 1);
    if (error || !data?.length) break;
    rows.push(...(data as unknown as Row[]));
    if (data.length < PAGE) break;
  }
  return rows;
}

export async function GET() {
  const products = await activeProducts();

  const items = products
    .filter((p) => p.images?.[0]?.url && Number(p.price) > 0)
    .map((p) => {
      const price = Number(p.price);
      const compareAt = p.compare_at_price != null ? Number(p.compare_at_price) : null;
      const onSale = compareAt != null && compareAt > price;
      const images = (p.images ?? []).map((i) => i.url).filter(Boolean);
      const title = p.name_ar.slice(0, 150);
      const description = plain(p.description_ar || p.name_ar);

      return [
        "    <item>",
        `      <g:id>${xml(p.id)}</g:id>`,
        `      <g:title>${xml(title)}</g:title>`,
        `      <g:description>${xml(description)}</g:description>`,
        `      <g:link>${xml(`${SITE_URL}/ar/product/${p.slug}`)}</g:link>`,
        `      <g:image_link>${xml(images[0])}</g:image_link>`,
        ...images.slice(1, 11).map((u) => `      <g:additional_image_link>${xml(u)}</g:additional_image_link>`),
        // A product with a compare-at price shows the discount in Shopping ads.
        `      <g:price>${money(onSale ? compareAt! : price)}</g:price>`,
        ...(onSale ? [`      <g:sale_price>${money(price)}</g:sale_price>`] : []),
        `      <g:availability>${(p.stock ?? 0) > 0 ? "in_stock" : "out_of_stock"}</g:availability>`,
        `      <g:brand>${xml(BRAND)}</g:brand>`,
        "      <g:condition>new</g:condition>",
        // No GTIN/MPN for these products.
        "      <g:identifier_exists>no</g:identifier_exists>",
        ...(p.mb_categories?.name_ar ? [`      <g:product_type>${xml(p.mb_categories.name_ar)}</g:product_type>`] : []),
        "    </item>",
      ].join("\n");
    });

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
    "  <channel>",
    `    <title>${xml(BRAND)}</title>`,
    `    <link>${xml(SITE_URL)}</link>`,
    `    <description>${xml("منتجات متجر مسعد بابا")}</description>`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
