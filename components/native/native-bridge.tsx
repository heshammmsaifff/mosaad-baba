"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Capacitor } from "@capacitor/core";
import { savePushToken } from "@/lib/push-actions";

/**
 * Glue between the website and the mobile app shell (Capacitor). Renders
 * nothing and does nothing in a normal browser; inside the app it hides the
 * splash, wires the Android back button, opens deep links and notification
 * taps inside the app, and registers the device for push notifications.
 */
export function NativeBridge({ locale }: { locale: string }) {
  const router = useRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const cleanups: (() => void)[] = [];
    let cancelled = false;

    // Only follow links into this site; anything else stays outside the app.
    const openInApp = (raw: string | undefined) => {
      if (!raw) return;
      try {
        const url = new URL(raw, window.location.origin);
        if (url.origin !== window.location.origin && !/mosaadbaba\.com$/.test(url.hostname)) return;
        router.push(`${url.pathname}${url.search}${url.hash}`);
      } catch {
        // malformed link — ignore
      }
    };

    (async () => {
      const [{ App }, { SplashScreen }, { StatusBar, Style }] = await Promise.all([
        import("@capacitor/app"),
        import("@capacitor/splash-screen"),
        import("@capacitor/status-bar"),
      ]);
      if (cancelled) return;

      SplashScreen.hide().catch(() => {});
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});

      const back = await App.addListener("backButton", ({ canGoBack }) => {
        if (canGoBack) window.history.back();
        else App.exitApp();
      });
      const link = await App.addListener("appUrlOpen", ({ url }) => openInApp(url));
      cleanups.push(() => back.remove(), () => link.remove());

      // Registering before Firebase is configured in the app crashes Android,
      // so push stays off until NEXT_PUBLIC_PUSH_ENABLED=true is set.
      if (process.env.NEXT_PUBLIC_PUSH_ENABLED !== "true") return;
      if (!Capacitor.isPluginAvailable("PushNotifications")) return;
      const { PushNotifications } = await import("@capacitor/push-notifications");
      const reg = await PushNotifications.addListener("registration", ({ value }) => {
        savePushToken(value, Capacitor.getPlatform(), locale).catch(() => {});
      });
      const tap = await PushNotifications.addListener(
        "pushNotificationActionPerformed",
        ({ notification }) => openInApp(notification.data?.url as string | undefined),
      );
      cleanups.push(() => reg.remove(), () => tap.remove());

      const perm = await PushNotifications.checkPermissions();
      const granted =
        perm.receive === "granted" ||
        (perm.receive === "prompt" &&
          (await PushNotifications.requestPermissions()).receive === "granted");
      if (granted && !cancelled) await PushNotifications.register();
    })().catch(() => {});

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, [locale, router]);

  return null;
}
