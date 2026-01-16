export type ActionType =
  | "analyze"
  | "execute"
  | "trigger-fault"
  | "reset-demo";

export type ActionRecord = {
  id: string;
  incident_id: string | null;
  action_type: ActionType;
  approved_by: string;
  approved_at: string;
  outcome: string;
  dry_run: boolean;
  idempotency_key: string | null;
};

type ActionResult = {
  record: ActionRecord;
  cached: boolean;
};

const actionLog: ActionRecord[] = [];
const idempotencyCache = new Map<string, ActionRecord>();

function buildIdempotencyKey(
  actionType: ActionType,
  incidentId: string | null,
  idempotencyKey: string | null
) {
  if (!idempotencyKey) {
    return null;
  }

  return `${actionType}:${incidentId ?? "none"}:${idempotencyKey}`;
}

export function recordAction(input: {
  incidentId: string | null;
  actionType: ActionType;
  approvedBy: string;
  outcome: string;
  dryRun: boolean;
  idempotencyKey: string | null;
}): ActionRecord {
  const record: ActionRecord = {
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    incident_id: input.incidentId,
    action_type: input.actionType,
    approved_by: input.approvedBy,
    approved_at: new Date().toISOString(),
    outcome: input.outcome,
    dry_run: input.dryRun,
    idempotency_key: input.idempotencyKey,
  };

  actionLog.unshift(record);

  const cacheKey = buildIdempotencyKey(
    input.actionType,
    input.incidentId,
    input.idempotencyKey
  );
  if (cacheKey) {
    idempotencyCache.set(cacheKey, record);
  }

  return record;
}

export function checkIdempotency(input: {
  actionType: ActionType;
  incidentId: string | null;
  idempotencyKey: string | null;
}): ActionResult | null {
  const cacheKey = buildIdempotencyKey(
    input.actionType,
    input.incidentId,
    input.idempotencyKey
  );
  if (!cacheKey) {
    return null;
  }

  const record = idempotencyCache.get(cacheKey);
  if (!record) {
    return null;
  }

  return { record, cached: true };
}

export function listActionLog() {
  return actionLog;
}
