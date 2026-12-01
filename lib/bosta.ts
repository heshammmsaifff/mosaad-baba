import "server-only";
import { unstable_cache } from "next/cache";

/**
 * Bosta (Egyptian courier) API. Docs: https://docs.bosta.co
 *
 * BOSTA_API_KEY      Read/Write key (Bosta dashboard → Settings → API Integration)
 * BOSTA_WEBHOOK_SECRET  any long random string; Bosta sends it back on every
 *                    status update so /api/bosta/webhook can trust the call
 * BOSTA_API_BASE     optional, defaults to the live API
 */
const API_BASE = process.env.BOSTA_API_BASE || "https://app.bosta.co/api/v2";
const EGYPT_ID = "60e4482c7cb7d4bc4849c4d5";

export const bostaConfigured = () => Boolean(process.env.BOSTA_API_KEY);

/** Our governorate keys → Bosta city ids. Matrouh also covers the North Coast. */
export const GOVERNORATE_TO_BOSTA: Record<string, string[]> = {
  cairo: ["FceDyHXwpSYYF9zGW"],
  giza: ["0064Qb0OgcA"],
  qalyubia: ["yp3atroeTwnyiBNKE"],
  alexandria: ["Jrb6X6ucjiYgMP4T7"],
  dakahlia: ["RrDhS8YYsXAwZ9Zfo"],
  sharqia: ["6ExcoGbpYHnggP8JD"],
  gharbia: ["K3RwC677J8kJytdZD"],
  monufia: ["ruBSjGBDX9wpRa3cc"],
  "kafr-el-sheikh": ["ByP7rFCjL6XzF6j4S"],
  beheira: ["g3GchTSmCgR2JynsJ"],
  damietta: ["qoZvYcZ8Cqji4pGp5"],
  "port-said": ["skFtf6ZmKo8kBEBDK"],
  ismailia: ["PJqNriLtFtx2cfkKP"],
  suez: ["PickurJ5uJZ9rDTHW"],
  fayoum: ["BW5MiNxEirB7tuz2y"],
  "beni-suef": ["LzbbvTzZ7D2CgE2PL"],
  minya: ["si6eLnKjXqTFTMBj9"],
  assiut: ["7mDPAohM3ArSZmWTm"],
  sohag: ["n3EENg2adhuR9xBZK"],
  qena: ["vfTHTes3uGjAszgtg"],
  luxor: ["wgYEdH2WMzxGE2Ztp"],
  aswan: ["kLvZ5JY6LJPL5chzN"],
  "red-sea": ["r5TscLCNSjR2GimxQ"],
  "new-valley": ["w4yDVHVJWqa4HpbzA"],
  matrouh: ["KBpGiRZJMIx", "2hGtNLfRgqGrJjnW9"],
  "north-sinai": ["ZuCaDAVQlPT"],
  "south-sinai": ["nG_c44vHQht"],
};

export type BostaDistrict = {
  id: string;
  name_ar: string;
  name_en: string;
  /** Bosta city name, required in the drop-off address. */
  city: string;
};

type RawCity = {
  cityId: string;
  cityName: string;
  dropOffAvailability: boolean;
  districts: {
    districtId: string;
    districtName: string;
    districtOtherName: string;
    dropOffAvailability: boolean;
  }[];
};

/** Bosta's public district list, refreshed once a day. */
const fetchCities = unstable_cache(
  async (): Promise<RawCity[]> => {
    const res = await fetch(`${API_BASE}/cities/getAllDistricts?countryId=${EGYPT_ID}`);
    if (!res.ok) throw new Error(`bosta districts ${res.status}`);
    const json = (await res.json()) as { data?: RawCity[] };
    return json.data ?? [];
  },
  ["bosta-districts"],
  { revalidate: 86400 },
);

/** Districts Bosta delivers to inside one of our governorates. Empty on error. */
export async function bostaDistrictsFor(governorateKey: string): Promise<BostaDistrict[]> {
  const cityIds = GOVERNORATE_TO_BOSTA[governorateKey];
  if (!cityIds) return [];
  try {
    const cities = await fetchCities();
    return cities
      .filter((c) => cityIds.includes(c.cityId) && c.dropOffAvailability)
      .flatMap((c) =>
        c.districts
          .filter((d) => d.dropOffAvailability)
          .map((d) => ({
            id: d.districtId,
            name_ar: d.districtOtherName || d.districtName,
            name_en: d.districtName,
            city: c.cityName,
          })),
      )
      .sort((a, b) => a.name_ar.localeCompare(b.name_ar, "ar"));
  } catch {
    return [];
  }
}

/** Egyptian mobile in Bosta's 01xxxxxxxxx form, or null. */
export function bostaPhone(raw: string): string | null {
  let d = raw.replace(/[^\d]/g, "").replace(/^0020/, "").replace(/^20(?=1\d{9}$)/, "");
  if (/^1\d{9}$/.test(d)) d = `0${d}`;
  return /^01[0125]\d{8}$/.test(d) ? d : null;
}

async function call<T>(
  path: string,
  body?: unknown,
): Promise<{ ok: true; data: T } | { ok: false; error: string; status?: number }> {
  const key = process.env.BOSTA_API_KEY;
  if (!key) return { ok: false, error: "BOSTA_API_KEY is not set" };
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      message?: string;
      data?: T;
    };
    if (!res.ok || json.success === false) {
      return { ok: false, error: json.message || `Bosta error ${res.status}`, status: res.status };
    }
    return { ok: true, data: json.data as T };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Bosta unreachable" };
  }
}

export type BostaDeliveryInput = {
  orderNumber: number;
  cod: number;
  itemsCount: number;
  description: string;
  goodsValue: number;
  city: string;
  districtId: string;
  address: string;
  receiverName: string;
  phone: string;
  email?: string | null;
  notes?: string;
  images: string[];
  webhookUrl: string;
  webhookSecret: string;
};

/** Creates a "Deliver" (type 10) shipment. Returns Bosta's id and tracking number. */
export async function createBostaDelivery(input: BostaDeliveryInput) {
  const [firstName, ...rest] = input.receiverName.trim().split(/\s+/);
  const images = input.images.filter((u) => /^https:\/\//.test(u)).slice(0, 10);

  return call<{ _id: string; trackingNumber: string | number }>("/deliveries?apiVersion=1", {
    type: 10,
    cod: input.cod,
    businessReference: String(input.orderNumber),
    specs: {
      packageType: "Parcel",
      size: "SMALL",
      packageDetails: {
        itemsCount: input.itemsCount,
        description: input.description.slice(0, 200),
      },
    },
    goodsInfo: { amount: input.goodsValue },
    notes: input.notes?.slice(0, 200),
    dropOffAddress: {
      city: input.city,
      districtId: input.districtId,
      firstLine: input.address,
    },
    receiver: {
      firstName: firstName || input.receiverName,
      lastName: rest.join(" ") || "-",
      phone: input.phone,
      ...(input.email ? { email: input.email } : {}),
    },
    // Customers may open the package before paying; Bosta needs product photos for that.
    ...(images.length
      ? {
          allowToOpenPackage: true,
          deliveryImages: [{ type: "ALLOW_TO_OPEN_THE_PACKAGE", images }],
        }
      : {}),
    webhookUrl: input.webhookUrl,
    webhookCustomHeaders: { Authorization: input.webhookSecret },
  });
}

/** Air waybills as a base64 PDF (up to 50 at a time). */
export async function printBostaAwb(trackingNumbers: string[], lang: "ar" | "en") {
  return call<string>("/deliveries/mass-awb", {
    trackingNumbers: trackingNumbers.join(","),
    requestedAwbType: "A4",
    lang,
  });
}

/** Current state of a shipment, read straight from Bosta. */
export async function getBostaDelivery(trackingNumber: string) {
  return call<{ _id: string; state?: { code?: number; value?: string } }>(
    `/deliveries/business/${encodeURIComponent(trackingNumber)}`,
  );
}

/** Shipment is over without reaching the customer: the order may be shipped again. */
export const BOSTA_ENDED_STATES = [46, 48, 49, 100, 101];

/** Bosta state code → our order status (null = leave ours as it is). */
export function statusForBostaState(code: number): "processing" | "shipped" | "completed" | "cancelled" | null {
  if (code === 10 || code === 11 || code === 20) return "processing";
  if ([21, 24, 30, 41].includes(code)) return "shipped";
  if (code === 45) return "completed";
  // 48 terminated (deleted from Bosta's dashboard), 49 canceled (e.g. the
  // customer cancelled on Bosta's WhatsApp confirmation), 46 returned,
  // 100 lost, 101 damaged.
  if (BOSTA_ENDED_STATES.includes(code)) return "cancelled";
  return null; // 47 exception, 102–105 etc.: keep status, show the reason
}

const STATE_LABELS: Record<number, [string, string]> = {
  10: ["تم طلب الاستلام", "Pickup requested"],
  11: ["في انتظار خط السير", "Waiting for route"],
  20: ["تم تعيين مندوب", "Route assigned"],
  21: ["اتاستلم من المتجر", "Picked up from business"],
  24: ["في مخزن بسطة", "At Bosta warehouse"],
  30: ["في الطريق بين الفروع", "In transit"],
  41: ["مع المندوب في الطريق للعميل", "Out for delivery"],
  45: ["اتسلّم للعميل", "Delivered"],
  46: ["رجع للمتجر", "Returned to business"],
  47: ["مشكلة في التوصيل", "Delivery exception"],
  48: ["اتلغت", "Terminated"],
  49: ["اتلغت", "Canceled"],
  100: ["ضاعت", "Lost"],
  101: ["اتلفت", "Damaged"],
  102: ["تحت المراجعة", "Investigation"],
  103: ["مستنية إجراء منك", "Awaiting your action"],
  105: ["متوقفة مؤقتاً", "On hold"],
};

export function bostaStateLabel(code: number, locale: string): string {
  const l = STATE_LABELS[code];
  return l ? (locale === "ar" ? l[0] : l[1]) : String(code);
}

export const bostaTrackingUrl = (tracking: string) =>
  `https://bosta.co/tracking-shipments?shipment-number=${encodeURIComponent(tracking)}`;
