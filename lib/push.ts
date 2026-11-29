import "server-only";
import { createSign } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Push notifications to the mobile app through Firebase Cloud Messaging
 * (HTTP v1 API; FCM delivers to both Android and iOS).
 *
 * Off until FIREBASE_SERVICE_ACCOUNT holds the JSON of a Firebase service
 * account (Project settings → Service accounts → Generate new private key).
 * Every call is a no-op without it, so nothing breaks before setup.
 */

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const sa = JSON.parse(raw) as ServiceAccount;
    return sa.project_id && sa.client_email && sa.private_key ? sa : null;
  } catch {
    return null;
  }
}

let cachedToken: { value: string; expires: number } | null = null;

const b64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** OAuth access token for FCM, signed locally (no Google SDK needed). */
async function accessToken(sa: ServiceAccount): Promise<string | null> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expires > now + 60) return cachedToken.value;

  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const jwt = `${header}.${claims}.${b64url(signer.sign(sa.private_key.replace(/\\n/g, "\n")))}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: json.access_token, expires: now + json.expires_in };
  return json.access_token;
}

export type PushMessage = {
  title: string;
  body: string;
  /** Site path the app opens when the notification is tapped, e.g. "/ar/track". */
  url?: string;
};

/**
 * Sends to every device of a user, in each device's language. Dead tokens
 * are removed. Never throws.
 */
export async function sendPushToUser(
  userId: string,
  build: (locale: string) => PushMessage | null,
): Promise<void> {
  const sa = serviceAccount();
  const db = createServiceClient();
  if (!sa || !db) return;

  try {
    const { data } = await db
      .from("mb_push_tokens")
      .select("token, locale")
      .eq("user_id", userId);
    const devices = (data ?? []) as { token: string; locale: string }[];
    if (!devices.length) return;

    const auth = await accessToken(sa);
    if (!auth) return;

    await Promise.all(
      devices.map(async ({ token, locale }) => {
        const message = build(locale);
        if (!message) return;
        const res = await fetch(
          `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              message: {
                token,
                notification: { title: message.title, body: message.body },
                data: message.url ? { url: message.url } : undefined,
                apns: { payload: { aps: { sound: "default" } } },
              },
            }),
          },
        );
        // 404 = token no longer registered (app uninstalled).
        if (res.status === 404 || res.status === 400) {
          await db.from("mb_push_tokens").delete().eq("token", token);
        }
      }),
    );
  } catch (e) {
    console.warn("[push] send failed:", e);
  }
}
