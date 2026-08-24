// Shared (client + server) types for the admin-managed social channels.

export const SOCIAL_PLATFORMS = [
  "phone",
  "whatsapp",
  "email",
  "facebook",
  "instagram",
  "tiktok",
  "snapchat",
] as const;

export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export type SocialLink = {
  id: string;
  platform: SocialPlatform;
  /** URL for social platforms; phone number for whatsapp/phone; email address for email. */
  value: string;
  is_visible: boolean;
  sort_order: number;
};

/** Platforms whose value is a phone number rather than a URL. */
export function isPhoneLike(platform: SocialPlatform): boolean {
  return platform === "whatsapp" || platform === "phone";
}

/** Platform whose value is an email address. */
export function isEmailLike(platform: SocialPlatform): boolean {
  return platform === "email";
}

function phoneDigits(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `2${digits}`;
  return `20${digits}`;
}

/** Clickable href for a social link. */
export function socialHref(link: Pick<SocialLink, "platform" | "value">): string {
  switch (link.platform) {
    case "whatsapp":
      return `https://wa.me/${phoneDigits(link.value)}`;
    case "phone":
      return `tel:${link.value.replace(/[^\d+]/g, "")}`;
    case "email":
      return `mailto:${link.value.trim()}`;
    default:
      return /^https?:\/\//i.test(link.value) ? link.value : `https://${link.value}`;
  }
}

