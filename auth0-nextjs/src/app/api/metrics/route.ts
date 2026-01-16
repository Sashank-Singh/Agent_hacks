import { NextResponse } from "next/server";
import { authenticateRequest, handleAuthError, requireRoles } from "@/lib/api-auth";
import { getMetrics } from "@/lib/incident-store";

export async function GET(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    requireRoles(auth, ["engineer", "manager"]);
    return NextResponse.json({ metrics: getMetrics() });
  } catch (error) {
    return handleAuthError(error);
  }
}
