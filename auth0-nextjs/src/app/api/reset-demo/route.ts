import { NextResponse } from "next/server";
import { authenticateRequest, handleAuthError, requireRoles } from "@/lib/api-auth";
import { checkIdempotency, recordAction } from "@/lib/action-log";
import { resetIncidents } from "@/lib/incident-store";

export async function POST(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    requireRoles(auth, ["engineer"]);

    const idempotencyKey = request.headers.get("idempotency-key");
    const cached = checkIdempotency({
      actionType: "reset-demo",
      incidentId: null,
      idempotencyKey,
    });
    if (cached) {
      return NextResponse.json({ action: cached.record, cached: true });
    }

    const url = new URL(request.url);
    const dryRun = url.searchParams.get("dryRun") === "true";

    if (!dryRun) {
      resetIncidents();
    }

    const action = recordAction({
      incidentId: null,
      actionType: "reset-demo",
      approvedBy: auth.subject,
      outcome: dryRun ? "dry-run" : "reset",
      dryRun,
      idempotencyKey,
    });

    return NextResponse.json({ action });
  } catch (error) {
    return handleAuthError(error);
  }
}
