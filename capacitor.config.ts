import type { CapacitorConfig } from "@capacitor/cli";

// The Android app is a native shell around the deployed Docket site, opening its phone-first /mobile route. The AI routes
// (/api/ask, /api/extract, /api/fix) and the Groq key stay on the server; nothing secret ships in the APK.
// Point it at another deployment with: CAP_SERVER_URL=https://... npm run android:apk
// (scripts/make-android-assets.mjs uses the same variable and default for the offline page.)
const serverUrl = process.env.CAP_SERVER_URL || "https://docket-nova.vercel.app/mobile";

const config: CapacitorConfig = {
  appId: "com.docketnova.app",
  appName: "Docket",
  // Local fallback pages bundled in the APK (shown when the site can't be reached).
  webDir: "android-shell",
  backgroundColor: "#fbeff3",
  server: {
    url: serverUrl,
    errorPath: "offline.html",
  },
  android: {
    // HTTPS only: no cleartext traffic, no mixed content.
    allowMixedContent: false,
  },
};

export default config;
