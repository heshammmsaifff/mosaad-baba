import { NextResponse } from "next/server";

/**
 * Android App Links: proves the app is allowed to open mosaadbaba.com links.
 * ANDROID_CERT_SHA256 = the "SHA-256 certificate fingerprint" of the app
 * signing key (Play Console → Setup → App signing). Comma-separate several.
 */
export function GET() {
  const fingerprints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!fingerprints.length) return new NextResponse(null, { status: 404 });

  return NextResponse.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "com.mosaadbaba.app",
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]);
}
