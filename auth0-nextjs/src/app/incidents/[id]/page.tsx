import Link from "next/link";
import { auth0 } from "@/lib/auth0";
import { getAppBaseUrl } from "@/lib/base-url";
import { getUserRoles, hasRole } from "@/lib/roles";
import IncidentActions from "@/components/IncidentActions";
import LoginButton from "@/components/LoginButton";
import LogoutButton from "@/components/LogoutButton";

type Params = {
  params: {
    id: string;
  };
};

export default async function IncidentDetailPage({ params }: Params) {
  const session = await auth0.getSession();
  const user = session?.user as Record<string, unknown> | undefined;

  if (!user) {
    return (
      <div className="app-container">
        <div className="main-card-wrapper">
          <h1 className="main-title">Incident Detail</h1>
          <div className="action-card">
            <p className="action-text">Log in to view incident details.</p>
            <LoginButton />
          </div>
        </div>
      </div>
    );
  }

  const baseUrl = getAppBaseUrl();
  let response: Response | null = null;
  let fetchError: string | null = null;

  try {
    const { token } = await auth0.getAccessToken({
      audience: process.env.AUTH0_AUDIENCE,
    });
    response = await fetch(
      new URL(`/api/incidents/${params.id}`, baseUrl),
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      }
    );
  } catch (error) {
    fetchError = "Unable to load incident. Re-authenticate and try again.";
  }

  if (!response || !response.ok) {
    const title =
      response?.status === 404
        ? "Incident Not Found"
        : "Unable to load incident";
    const message =
      response?.status === 404
        ? "The incident ID was not found."
        : fetchError || "Re-authenticate and try again.";
    return (
      <div className="app-shell">
        <header className="top-bar">
          <div>
            <p className="eyebrow">Incident Control Room</p>
            <h1 className="page-title">{title}</h1>
            <p className="subtitle">{message}</p>
          </div>
          <div className="top-actions">
            <Link href="/incidents" className="button secondary">
              Back to Incidents
            </Link>
          </div>
        </header>
      </div>
    );
  }

  const payload = await response.json();
  const incident = payload.incident;
  const isEngineer = hasRole(user, "engineer");
  const roles = getUserRoles(user);

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Incident Control Room</p>
          <h1 className="page-title">{incident.title}</h1>
          <p className="subtitle">
            {incident.id} - {incident.service} - Access: {roles.join(", ")}
          </p>
        </div>
        <div className="top-actions">
          <Link href="/incidents" className="button secondary">
            Back to Incidents
          </Link>
          <LogoutButton />
        </div>
      </header>

      <main className="detail-grid">
        <section className="card">
          <div className="card-header">
            <h2>Summary</h2>
            <span className={`pill ${incident.severity}`}>
              {incident.severity.toUpperCase()}
            </span>
          </div>
          <p className="card-body">{incident.summary}</p>
          <div className="detail-row">
            <span>Status</span>
            <strong>{incident.status}</strong>
          </div>
          <div className="detail-row">
            <span>Detected</span>
            <strong>{new Date(incident.detectedAt).toLocaleString()}</strong>
          </div>
          <div className="detail-row">
            <span>Runbook</span>
            <strong>{incident.runbook}</strong>
          </div>
          {incident.analysis ? (
            <div className="analysis-block">
              <h3>Latest Analysis</h3>
              <p>{incident.analysis}</p>
            </div>
          ) : null}
          {incident.executedAt ? (
            <p className="muted-text">
              Execution completed at {new Date(incident.executedAt).toLocaleString()}.
            </p>
          ) : null}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Actions</h2>
          </div>
          <IncidentActions
            incidentId={incident.id}
            canAnalyze={isEngineer}
            canExecute={isEngineer}
          />
        </section>
      </main>
    </div>
  );
}
