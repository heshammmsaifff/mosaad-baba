/**
 * Rebuilds a product's image list in the order staff arranged it.
 *
 * The form posts already-saved images (`kept_images`) and newly picked files
 * (`newImages`) as two separate lists, and the server used to append the new
 * uploads after the kept ones. Moving a freshly added photo to the front — i.e.
 * making it the product's main image — was therefore undone on save.
 *
 * The uploader now also posts `image_order`, a JSON array of tokens:
 *   "k:<i>"  → the i-th entry of kept_images
 *   "n:<i>"  → the i-th newImages file (after upload)
 *
 * Plain module so it can be unit-tested outside Next.
 */

export type StoredImage = { url: string; alt_ar?: string; alt_en?: string };

const TOKEN = /^([kn]):(\d+)$/;

/**
 * @param kept      images the form asked to keep, in their posted order
 * @param uploaded  index-aligned with the posted newImages inputs; `null` for a
 *                  slot that was empty, invalid or skipped
 * @param orderJson the posted `image_order` value (missing on older clients)
 * @param max       hard cap on images per product
 *
 * Anything the manifest omits is still kept (appended in original order), so a
 * malformed or partial manifest can never make a saved image disappear.
 */
export function orderImages(
  kept: StoredImage[],
  uploaded: (StoredImage | null)[],
  orderJson: string | null | undefined,
  max: number,
): StoredImage[] {
  const out: StoredImage[] = [];
  const usedKept = new Set<number>();
  const usedNew = new Set<number>();

  let tokens: unknown = null;
  if (orderJson) {
    try {
      tokens = JSON.parse(orderJson);
    } catch {
      tokens = null;
    }
  }

  if (Array.isArray(tokens)) {
    for (const t of tokens) {
      if (typeof t !== "string") continue;
      const m = TOKEN.exec(t);
      if (!m) continue;
      const i = Number(m[2]);
      if (m[1] === "k") {
        if (usedKept.has(i) || !kept[i]) continue;
        usedKept.add(i);
        out.push(kept[i]);
      } else {
        const img = uploaded[i];
        if (usedNew.has(i) || !img) continue;
        usedNew.add(i);
        out.push(img);
      }
    }
  }

  kept.forEach((img, i) => {
    if (!usedKept.has(i)) out.push(img);
  });
  uploaded.forEach((img, i) => {
    if (img && !usedNew.has(i)) out.push(img);
  });

  return out.slice(0, max);
}
