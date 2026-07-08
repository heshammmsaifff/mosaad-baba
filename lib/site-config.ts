/**
 * Public site config. Set NEXT_PUBLIC_WHATSAPP_NUMBER in .env.local to the store
 * WhatsApp number in international format WITHOUT "+" (e.g. 201234567890).
 * The floating WhatsApp button only renders when a number is set.
 */
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

export function whatsappLink(text?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Normalize an Egyptian phone number for wa.me links (adds the 20 prefix). */
export function waPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `2${digits}`;
  return `20${digits}`;
}

/** wa.me link to an arbitrary customer number with a prefilled message. */
export function whatsappLinkTo(phone: string, text: string): string {
  return `https://wa.me/${waPhoneNumber(phone)}?text=${encodeURIComponent(text)}`;
}
