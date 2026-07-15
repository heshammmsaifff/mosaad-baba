"use client";

import { useEffect, useRef } from "react";
import { trackDonationView } from "@/lib/donation-actions";

/** Records one donate-page view on mount (admin sees the total). Renders nothing. */
export function DonationViewTracker() {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void trackDonationView();
  }, []);
  return null;
}
