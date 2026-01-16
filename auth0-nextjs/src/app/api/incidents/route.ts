import { NextResponse } from "next/server";
import { authenticateRequest, handleAuthError, requireRoles } from "@/lib/api-auth";
import { listIncidents } from "@/lib/incident-store";

export async function GET(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    requireRoles(auth, ["engineer", "manager"]);
    return NextResponse.json({ incidents: listIncidents() });
  } catch (error) {
    return handleAuthError(error);
  }
}
