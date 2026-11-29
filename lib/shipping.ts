import type { Market } from "@/lib/market";

// Egyptian governorates + flat shipping fee (EGP) per governorate.
// Free shipping for orders at/above FREE_SHIPPING_THRESHOLD.
// Edit these values freely; later this can move to a DB table + dashboard.

export const FREE_SHIPPING_THRESHOLD = 1500;

export type Governorate = {
  key: string;
  name_ar: string;
  name_en: string;
  fee: number;
};

export const GOVERNORATES: Governorate[] = [
  { key: "cairo", name_ar: "القاهرة", name_en: "Cairo", fee: 40 },
  { key: "giza", name_ar: "الجيزة", name_en: "Giza", fee: 40 },
  { key: "qalyubia", name_ar: "القليوبية", name_en: "Qalyubia", fee: 45 },
  { key: "alexandria", name_ar: "الإسكندرية", name_en: "Alexandria", fee: 55 },
  { key: "dakahlia", name_ar: "الدقهلية", name_en: "Dakahlia", fee: 55 },
  { key: "sharqia", name_ar: "الشرقية", name_en: "Sharqia", fee: 55 },
  { key: "gharbia", name_ar: "الغربية", name_en: "Gharbia", fee: 55 },
  { key: "monufia", name_ar: "المنوفية", name_en: "Monufia", fee: 55 },
  {
    key: "kafr-el-sheikh",
    name_ar: "كفر الشيخ",
    name_en: "Kafr El Sheikh",
    fee: 60,
  },
  { key: "beheira", name_ar: "البحيرة", name_en: "Beheira", fee: 60 },
  { key: "damietta", name_ar: "دمياط", name_en: "Damietta", fee: 60 },
  { key: "port-said", name_ar: "بورسعيد", name_en: "Port Said", fee: 65 },
  { key: "ismailia", name_ar: "الإسماعيلية", name_en: "Ismailia", fee: 65 },
  { key: "suez", name_ar: "السويس", name_en: "Suez", fee: 65 },
  { key: "fayoum", name_ar: "الفيوم", name_en: "Fayoum", fee: 65 },
  { key: "beni-suef", name_ar: "بني سويف", name_en: "Beni Suef", fee: 70 },
  { key: "minya", name_ar: "المنيا", name_en: "Minya", fee: 75 },
  { key: "assiut", name_ar: "أسيوط", name_en: "Assiut", fee: 80 },
  { key: "sohag", name_ar: "سوهاج", name_en: "Sohag", fee: 85 },
  { key: "qena", name_ar: "قنا", name_en: "Qena", fee: 90 },
  { key: "luxor", name_ar: "الأقصر", name_en: "Luxor", fee: 90 },
  { key: "aswan", name_ar: "أسوان", name_en: "Aswan", fee: 95 },
  { key: "red-sea", name_ar: "البحر الأحمر", name_en: "Red Sea", fee: 100 },
  {
    key: "new-valley",
    name_ar: "الوادي الجديد",
    name_en: "New Valley",
    fee: 110,
  },
  { key: "matrouh", name_ar: "مطروح", name_en: "Matrouh", fee: 100 },
  {
    key: "north-sinai",
    name_ar: "شمال سيناء",
    name_en: "North Sinai",
    fee: 110,
  },
  {
    key: "south-sinai",
    name_ar: "جنوب سيناء",
    name_en: "South Sinai",
    fee: 110,
  },
];

export function governorateByKey(key: string): Governorate | undefined {
  return GOVERNORATES.find((g) => g.key === key);
}

/** Temporary flat fee (SAR) for every Saudi region until real rates are set. */
export const SA_SHIPPING_FEE = 30;

const sa = (key: string, name_ar: string, name_en: string): Governorate => ({
  key: `sa-${key}`,
  name_ar,
  name_en,
  fee: SA_SHIPPING_FEE,
});

/** The 13 Saudi administrative regions. */
export const SA_REGIONS: Governorate[] = [
  sa("riyadh", "الرياض", "Riyadh"),
  sa("makkah", "مكة المكرمة", "Makkah"),
  sa("madinah", "المدينة المنورة", "Madinah"),
  sa("eastern", "المنطقة الشرقية", "Eastern Province"),
  sa("qassim", "القصيم", "Al-Qassim"),
  sa("asir", "عسير", "Asir"),
  sa("tabuk", "تبوك", "Tabuk"),
  sa("hail", "حائل", "Ha'il"),
  sa("northern", "الحدود الشمالية", "Northern Borders"),
  sa("jazan", "جازان", "Jazan"),
  sa("najran", "نجران", "Najran"),
  sa("baha", "الباحة", "Al-Bahah"),
  sa("jouf", "الجوف", "Al-Jouf"),
];

export function regionsFor(market: Market): Governorate[] {
  return market === "sa" ? SA_REGIONS : GOVERNORATES;
}

/** Shipping fee for a region given the cart subtotal (0 = free/unknown). */
export function shippingFee(
  governorateKey: string,
  subtotal: number,
  market: Market = "eg",
): number {
  if (!governorateKey) return 0;
  if (market === "sa") {
    return SA_REGIONS.find((r) => r.key === governorateKey)?.fee ?? 0;
  }
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  return governorateByKey(governorateKey)?.fee ?? 0;
}
