import { NextResponse } from "next/server";

/**
 * iOS Universal Links: proves the app is allowed to open mosaadbaba.com links.
 * APPLE_TEAM_ID = the 10-character Team ID (developer.apple.com → Membership).
 */
export function GET() {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  if (!teamId) return new NextResponse(null, { status: 404 });

  return NextResponse.json({
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.com.mosaadbaba.app`],
          components: [
            { "/": "/api/*", exclude: true },
            { "/": "/*/dashboard*", exclude: true },
            { "/": "/*" },
          ],
        },
      ],
    },
  });
}
