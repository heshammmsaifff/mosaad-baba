"use client";

import { createContext, useContext } from "react";
import type { SocialLink } from "@/lib/social-types";

/**
 * Visible social links, fetched once in the locale layout and shared with
 * client components (footer, etc.) via context.
 */
const SocialLinksContext = createContext<SocialLink[]>([]);

export function SocialLinksProvider({
  links,
  children,
}: {
  links: SocialLink[];
  children: React.ReactNode;
}) {
  return (
    <SocialLinksContext.Provider value={links}>
      {children}
    </SocialLinksContext.Provider>
  );
}

export function useSocialLinks(): SocialLink[] {
  return useContext(SocialLinksContext);
}
