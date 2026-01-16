"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  incidentId: string;
  canAnalyze: boolean;
  canExecute: boolean;
};

async function getAccessToken() {
  const response = await fetch("/api/access-token");
  if (!response.ok) {
    throw new Error("Unable to fetch access token");
  }

  const payload = await response.json();
  return payload.accessToken as string;
}

export default function IncidentActions({
  incidentId,
  canAnalyze,
  canExecute,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [dryRun, setDryRun] = useState(false);

  const runAction = async (endpoint: string, label: string) => {
    setLoadingAction(label);
    setStatus(null);
    try {
      const token = await getAccessToken();
      const url = new URL(endpoint, window.location.origin);
      if (dryRun) {
        url.searchParams.set("dryRun", "true");
      }

      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Request failed");
      }

      setStatus(dryRun ? `${label} dry run completed.` : `${label} completed.`);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unexpected error";
      setStatus(`Action failed: ${message}`);
    } finally {
      setLoadingAction(null);
    }
  };

  if (!canAnalyze && !canExecute) {
    return (
      <p className="muted-text">
        Read-only access enabled. Ask an engineer to run actions.
      </p>
    );
  }

  return (
    <div className="action-stack">
      <label className="checkbox">
        <input
          type="checkbox"
          checked={dryRun}
          onChange={(event) => setDryRun(event.target.checked)}
        />
        Dry run
      </label>
      {canAnalyze ? (
        <button
          className="button secondary"
          onClick={() =>
            runAction(`/api/incidents/${incidentId}/analyze`, "Analysis")
          }
          disabled={loadingAction !== null}
        >
          {loadingAction === "Analysis" ? "Analyzing..." : "Analyze"}
        </button>
      ) : null}
      {canExecute ? (
        <button
          className="button primary"
          onClick={() =>
            runAction(`/api/incidents/${incidentId}/execute`, "Execution")
          }
          disabled={loadingAction !== null}
        >
          {loadingAction === "Execution"
            ? "Executing..."
            : "Approve & Execute"}
        </button>
      ) : null}
      {status ? <p className="muted-text">{status}</p> : null}
    </div>
  );
}
