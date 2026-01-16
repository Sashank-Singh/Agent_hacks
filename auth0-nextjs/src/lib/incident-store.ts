export type IncidentStatus =
  | "open"
  | "investigating"
  | "mitigated"
  | "resolved";

export type Incident = {
  id: string;
  title: string;
  service: string;
  severity: "sev1" | "sev2" | "sev3";
  status: IncidentStatus;
  detectedAt: string;
  summary: string;
  runbook: string;
  analysis?: string;
  executedAt?: string;
};

const baseIncidents: Incident[] = [
  {
    id: "inc-1001",
    title: "Payments latency spike",
    service: "payments-api",
    severity: "sev1",
    status: "investigating",
    detectedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    summary: "P95 latency exceeded 2s across two regions.",
    runbook: "Rollback canary and drain unhealthy pods.",
  },
  {
    id: "inc-1002",
    title: "Kafka consumer lag",
    service: "event-pipeline",
    severity: "sev2",
    status: "open",
    detectedAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    summary: "Lag rising on critical topics for ops events.",
    runbook: "Scale consumers, verify broker health.",
  },
  {
    id: "inc-1003",
    title: "Elevated auth errors",
    service: "auth-gateway",
    severity: "sev3",
    status: "open",
    detectedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    summary: "HTTP 401 rate increased after config deploy.",
    runbook: "Revert config bundle and validate JWKS cache.",
  },
];

let incidents: Incident[] = [...baseIncidents];
let injectedCount = 0;

export function listIncidents() {
  return incidents;
}

export function getIncident(id: string) {
  return incidents.find((incident) => incident.id === id) ?? null;
}

export function updateIncident(id: string, updates: Partial<Incident>) {
  incidents = incidents.map((incident) =>
    incident.id === id ? { ...incident, ...updates } : incident
  );
  return getIncident(id);
}

export function createIncident(mode: "latency" | "errors" | "db" = "latency") {
  injectedCount += 1;
  const nextId = `inc-20${String(injectedCount).padStart(2, "0")}`;

  const presets = {
    latency: {
      title: "Edge latency regression",
      service: "edge-router",
      severity: "sev2" as const,
      summary: "Synthetic packet latency breached 400ms budget.",
      runbook: "Drain hot shard and roll back last config.",
    },
    errors: {
      title: "Error spike in checkout",
      service: "checkout-api",
      severity: "sev1" as const,
      summary: "Synthetic 5xx rate exceeded 3% for 10 minutes.",
      runbook: "Disable feature flag, roll back release.",
    },
    db: {
      title: "Database saturation alert",
      service: "orders-db",
      severity: "sev2" as const,
      summary: "Write latency rising due to lock contention.",
      runbook: "Throttle writes and scale replicas.",
    },
  };

  const preset = presets[mode];
  const incident: Incident = {
    id: nextId,
    title: preset.title,
    service: preset.service,
    severity: preset.severity,
    status: "open",
    detectedAt: new Date().toISOString(),
    summary: preset.summary,
    runbook: preset.runbook,
  };

  incidents = [incident, ...incidents];
  return incident;
}

export function resetIncidents() {
  incidents = [...baseIncidents];
  injectedCount = 0;
  return incidents;
}

export function getMetrics() {
  const open = incidents.filter((incident) => incident.status !== "resolved")
    .length;
  const sev1 = incidents.filter((incident) => incident.severity === "sev1")
    .length;
  const sev2 = incidents.filter((incident) => incident.severity === "sev2")
    .length;
  const sev3 = incidents.filter((incident) => incident.severity === "sev3")
    .length;

  return {
    total: incidents.length,
    open,
    sev1,
    sev2,
    sev3,
  };
}
