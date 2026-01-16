"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

async function getAccessToken() {
  const response = await fetch("/api/access-token");
  if (!response.ok) {
    throw new Error("Unable to fetch access token");
  }

  const payload = await response.json();
  return payload.accessToken as string;
}

const modes = [
  { value: "latency", label: "Latency" },
  { value: "errors", label: "Errors" },
  { value: "db", label: "DB" },
] as const;

export default function TriggerFaultButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dryRun, setDryRun] = useState(false);

  const triggerFault = async (mode: string) => {
    setLoading(true);
    setMessage(null);
    try {
      const token = await getAccessToken();
      const url = new URL("/api/trigger-fault", window.location.origin);
      url.searchParams.set("mode", mode);
      if (dryRun) {
        url.searchParams.set("dryRun", "true");
      }

      const response = await fetch(url.toString(), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Failed to trigger fault");
      }

      setMessage(
        dryRun ? "Dry run complete." : "Fault injected. Incident queued."
      );
      router.refresh();
    } catch (error) {
      const text = error instanceof Error ? error.message : "Unexpected error";
      setMessage(`Trigger failed: ${text}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="action-stack">
      <div className="mode-row">
        {modes.map((mode) => (
          <button
            key={mode.value}
            className="button danger"
            onClick={() => triggerFault(mode.value)}
            disabled={loading}
          >
            {loading ? "Triggering..." : `Trigger ${mode.label}`}
          </button>
        ))}
      </div>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={dryRun}
          onChange={(event) => setDryRun(event.target.checked)}
        />
        Dry run
      </label>
      <button
        className="button secondary"
        onClick={async () => {
          setLoading(true);
          setMessage(null);
          try {
            const token = await getAccessToken();
            const url = new URL("/api/reset-demo", window.location.origin);
            if (dryRun) {
              url.searchParams.set("dryRun", "true");
            }
            const response = await fetch(url.toString(), {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!response.ok) {
              const payload = await response.json().catch(() => ({}));
              throw new Error(payload.error || "Failed to reset demo");
            }
            setMessage(dryRun ? "Dry run complete." : "Demo reset.");
            router.refresh();
          } catch (error) {
            const text =
              error instanceof Error ? error.message : "Unexpected error";
            setMessage(`Reset failed: ${text}`);
          } finally {
            setLoading(false);
          }
        }}
        disabled={loading}
      >
        {loading ? "Working..." : "Reset Demo"}
      </button>
      {message ? <p className="muted-text">{message}</p> : null}
    </div>
  );
}
