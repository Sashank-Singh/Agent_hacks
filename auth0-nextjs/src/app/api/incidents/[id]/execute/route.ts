import { NextResponse } from "next/server";
import { authenticateRequest, handleAuthError, requireRoles } from "@/lib/api-auth";
import { checkIdempotency, recordAction } from "@/lib/action-log";
import { getIncident, updateIncident } from "@/lib/incident-store";

type Params = {
  params: {
    id: string;
  };
};

export async function POST(request: Request, { params }: Params) {
  try {
    const auth = await authenticateRequest(request);
    requireRoles(auth, ["engineer"]);

    const idempotencyKey = request.headers.get("idempotency-key");
    const cached = checkIdempotency({
      actionType: "execute",
      incidentId: params.id,
      idempotencyKey,
    });
    if (cached) {
      return NextResponse.json({ action: cached.record, cached: true });
    }

    const incident = getIncident(params.id);
    if (!incident) {
      return NextResponse.json({ error: "Incident not found" }, { status: 404 });
    }

    const url = new URL(request.url);
    const dryRun = url.searchParams.get("dryRun") === "true";

    const updated = dryRun
      ? incident
      : updateIncident(params.id, {
          status: "resolved",
          executedAt: new Date().toISOString(),
        });

    const action = recordAction({
      incidentId: params.id,
      actionType: "execute",
      approvedBy: auth.subject,
      outcome: dryRun ? "dry-run" : "executed",
      dryRun,
      idempotencyKey,
    });

    return NextResponse.json({ incident: updated, action });
  } catch (error) {
    return handleAuthError(error);
  }
}
