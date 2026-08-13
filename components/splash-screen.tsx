"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Full-screen splash shown on initial load and briefly on page transitions.
 * - Initial load: visible ~700 ms then fades out.
 * - Route changes: flashes for ~400 ms then fades out.
 */
export function SplashScreen() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const isFirst = useRef(true);

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 700);
    const hideTimer = setTimeout(() => setVisible(false), 1050); // 700 + 350 fade
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  // ── Route transition ──────────────────────────────────────────────────────
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return; // skip the initial render — handled by the mount effect above
    }
    // New page started loading
    setFading(false);
    setVisible(true);

    const fadeTimer = setTimeout(() => setFading(true), 400);
    const hideTimer = setTimeout(() => setVisible(false), 750);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        transition: "opacity 350ms ease",
        animation: "splashContainerFadeOut 1.2s ease forwards",
      }}
      className={`
        fixed inset-0 z-[9999] flex flex-col items-center justify-center
        bg-white
        ${fading ? "opacity-0 pointer-events-none" : "opacity-100"}
      `}
    >
      {/* Logo */}
      <div className="relative animate-[pulse_1.6s_ease-in-out_infinite]">
        <Image
          src="/logo-with-text.png"
          alt="Mosaad Baba"
          width={220}
          height={180}
          priority
          className="object-contain drop-shadow-md"
        />
      </div>

      {/* Progress bar */}
      <div className="absolute bottom-0 start-0 end-0 h-1 overflow-hidden bg-brand-secondary/10">
        <div
          className="h-full bg-brand-primary origin-left"
          style={{
            animation: "splashBar 0.9s cubic-bezier(0.4, 0, 0.2, 1) forwards",
          }}
        />
      </div>

      <style>{`
        @keyframes splashBar {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        @keyframes splashContainerFadeOut {
          0%, 70% { opacity: 1; pointer-events: auto; }
          100%    { opacity: 0; pointer-events: none; }
        }
      `}</style>
    </div>
  );
}
