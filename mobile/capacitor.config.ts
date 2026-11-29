import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The app loads the live store (mosaadbaba.com), so every product, price and
 * fix on the website shows in the app immediately, without a store update.
 * `www/` only holds the screen shown when the site can't be reached.
 */
// For testing against a local dev server, e.g.
//   CAP_SERVER_URL=http://192.168.1.17:3000/ar npx cap sync
// then run from Android Studio. Leave it unset for store builds.
const serverUrl = process.env.CAP_SERVER_URL || "https://mosaadbaba.com/ar";

const config: CapacitorConfig = {
  appId: "com.mosaadbaba.app",
  appName: "مسعد بابا",
  webDir: "www",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    // Shown instead of a browser error page when there is no connection.
    errorPath: "offline.html",
    androidScheme: "https",
  },
  plugins: {
    SplashScreen: {
      // NativeBridge hides it as soon as the site renders; the timeout is a
      // safety net if the site can't (old deploy, slow network).
      launchAutoHide: true,
      launchShowDuration: 2500,
      backgroundColor: "#ffffff",
      showSpinner: false,
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
