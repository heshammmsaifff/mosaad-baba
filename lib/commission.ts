const TIERS = [
  { min: 10_000, rate: 0.04 },
  { min: 5_000, rate: 0.06 },
  { min: 2_000, rate: 0.08 },
  { min: 500, rate: 0.10 },
  { min: 0, rate: 0.12 },
] as const;

export function getCommissionRate(sellerPrice: number): number {
  for (const tier of TIERS) {
    if (sellerPrice >= tier.min) return tier.rate;
  }
  return 0.12;
}

export function calcCommission(sellerPrice: number): {
  rate: number;
  commission: number;
  finalPrice: number;
} {
  const rate = getCommissionRate(sellerPrice);
  const commission = Math.round(sellerPrice * rate * 100) / 100;
  const finalPrice = Math.round((sellerPrice + commission) * 100) / 100;
  return { rate, commission, finalPrice };
}
