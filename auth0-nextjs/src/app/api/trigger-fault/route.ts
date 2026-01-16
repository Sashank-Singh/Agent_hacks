import { NextResponse } from "next/server";
import { authenticateRequest, handleAuthError, requireRoles } from "@/lib/api-auth";
import { checkIdempotency, recordAction } from "@/lib/action-log";
import { createIncident } from "@/lib/incident-store";

export async function POST(request: Request) {
  try {
    const auth = await authenticateRequest(request);
    requireRoles(auth, ["engineer"]);

    const url = new URL(request.url);
    const modeParam = url.searchParams.get("mode");
    const mode =
      modeParam === "errors" || modeParam === "db" ? modeParam : "latency";
    const dryRun = url.searchParams.get("dryRun") === "true";
    const idempotencyKey = request.headers.get("idempotency-key");

    const cached = checkIdempotency({
      actionType: "trigger-fault",
      incidentId: null,
      idempotencyKey,
    });
    if (cached) {
      return NextResponse.json({ action: cached.record, cached: true });
    }

    const incident = dryRun ? null : createIncident(mode);
    const action = recordAction({
      incidentId: incident?.id ?? null,
      actionType: "trigger-fault",
      approvedBy: auth.subject,
      outcome: dryRun ? `dry-run-${mode}` : `triggered-${mode}`,
      dryRun,
      idempotencyKey,
    });

    return NextResponse.json({ incident, action }, { status: 201 });
  } catch (error) {
    return handleAuthError(error);
  }
}
