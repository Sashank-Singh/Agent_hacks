import { NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";

export async function GET() {
  const session = await auth0.getSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { token, expiresAt, scope, token_type, audience } =
    await auth0.getAccessToken({
      audience: process.env.AUTH0_AUDIENCE,
    });

  return NextResponse.json(
    { accessToken: token, expiresAt, scope, token_type, audience },
    { headers: { "Cache-Control": "no-store" } }
  );
}
