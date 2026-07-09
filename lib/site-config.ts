/**
 * Public site helpers. The store's WhatsApp number and other social channels
 * are managed by the admin in Dashboard → Social Links (mb_social_links) —
 * they no longer come from environment variables.
 */

/** Normalize an Egyptian phone number for wa.me links (adds the 20 prefix). */
export function waPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `2${digits}`;
  return `20${digits}`;
}

/** wa.me link to a phone number with a prefilled message. */
export function whatsappLinkTo(phone: string, text: string): string {
  return `https://wa.me/${waPhoneNumber(phone)}?text=${encodeURIComponent(text)}`;
}
