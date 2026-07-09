import {
  Facebook,
  Instagram,
  Music2,
  Ghost,
  MessageCircle,
  Phone,
  type LucideIcon,
} from "lucide-react";
import type { SocialPlatform } from "@/lib/social-types";

/** Brand-adjacent icons from lucide (TikTok → note, Snapchat → ghost). */
const ICONS: Record<SocialPlatform, LucideIcon> = {
  facebook: Facebook,
  instagram: Instagram,
  tiktok: Music2,
  snapchat: Ghost,
  whatsapp: MessageCircle,
  phone: Phone,
};

export const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  whatsapp: "WhatsApp",
  phone: "Phone",
};

export function SocialIcon({
  platform,
  size = 20,
}: {
  platform: SocialPlatform;
  size?: number;
}) {
  const Icon = ICONS[platform];
  return <Icon size={size} />;
}
