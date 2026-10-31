export function baseProductId(id: string): string {
  return id.split("__")[0];
}

export type B2G1ProductPromo = {
  baseId: string;
  name: string;
  totalQty: number;
  freeCount: number;
  discount: number;
  remainingForNextFree: number; // 1 or 2
};

export type B2G1CalculationResult = {
  totalDiscount: number;
  promos: B2G1ProductPromo[];
};

/**
 * Calculates Buy 2 Get 1 Free savings for cart items.
 * For every 3 pieces belonging to the same base product, 1 piece is 100% free.
 * If prices differ across variants, the cheapest unit(s) are discounted.
 */
export function calculateB2G1Savings(
  items: Array<{
    id: string;
    name?: string;
    price: number;
    qty?: number;
    quantity?: number;
    is_b2g1?: boolean;
  }>,
  b2g1Map?: Map<string, boolean> | Record<string, boolean>
): B2G1CalculationResult {
  if (!items || items.length === 0) {
    return { totalDiscount: 0, promos: [] };
  }

  // Group items by base product ID
  const groups = new Map<
    string,
    {
      baseId: string;
      name: string;
      isB2G1: boolean;
      units: number[]; // individual item prices
      totalQty: number;
    }
  >();

  for (const item of items) {
    if (!item.id) continue;
    const baseId = baseProductId(item.id);
    const qty = Math.max(1, Math.floor(Number(item.qty ?? item.quantity ?? 1)));
    const price = Number(item.price ?? 0);

    let isB2G1 = !!item.is_b2g1;
    if (b2g1Map) {
      const fromMap = b2g1Map instanceof Map ? b2g1Map.get(baseId) : b2g1Map[baseId];
      if (typeof fromMap === "boolean") {
        isB2G1 = fromMap;
      }
    }

    if (!groups.has(baseId)) {
      groups.set(baseId, {
        baseId,
        // Variant lines append " (size...)"; a plain product keeps its full name.
        name: (item.id.includes("__") ? (item.name || "").replace(/\s*\([^)]*\)\s*$/, "") : item.name || "").trim(),
        isB2G1,
        units: [],
        totalQty: 0,
      });
    }

    const grp = groups.get(baseId)!;
    if (isB2G1) {
      grp.isB2G1 = true;
    }
    grp.totalQty += qty;
    for (let i = 0; i < qty; i++) {
      grp.units.push(price);
    }
  }

  let totalDiscount = 0;
  const promos: B2G1ProductPromo[] = [];

  for (const grp of groups.values()) {
    if (!grp.isB2G1 || grp.totalQty === 0) continue;

    const freeCount = Math.floor(grp.totalQty / 3);
    const mod = grp.totalQty % 3;
    const remainingForNextFree = mod === 0 ? 3 : 3 - mod;

    let groupDiscount = 0;
    if (freeCount > 0) {
      // Sort ascending to make cheapest unit(s) free
      grp.units.sort((a, b) => a - b);
      groupDiscount = grp.units.slice(0, freeCount).reduce((sum, p) => sum + p, 0);
      totalDiscount += groupDiscount;
    }

    promos.push({
      baseId: grp.baseId,
      name: grp.name,
      totalQty: grp.totalQty,
      freeCount,
      discount: groupDiscount,
      remainingForNextFree,
    });
  }

  return { totalDiscount, promos };
}

