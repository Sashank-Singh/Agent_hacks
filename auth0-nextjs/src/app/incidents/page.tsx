import Link from "next/link";
import { auth0 } from "@/lib/auth0";
import { getAppBaseUrl } from "@/lib/base-url";
import { getUserRoles } from "@/lib/roles";
import LoginButton from "@/components/LoginButton";
import LogoutButton from "@/components/LogoutButton";

export default async function IncidentsPage() {
  const session = await auth0.getSession();
  const user = session?.user as Record<string, unknown> | undefined;

  if (!user) {
    return (
      <div className="app-container">
        <div className="main-card-wrapper">
          <h1 className="main-title">Incident Queue</h1>
          <div className="action-card">
            <p className="action-text">Log in to view incidents.</p>
            <LoginButton />
          </div>
        </div>
      </div>
    );
  }

  const baseUrl = getAppBaseUrl();
  let incidents: Array<{
    id: string;
    title: string;
    severity: string;
    status: string;
  }> = [];
  let fetchError: string | null = null;

  try {
    const { token } = await auth0.getAccessToken({
      audience: process.env.AUTH0_AUDIENCE,
    });
    const response = await fetch(new URL("/api/incidents", baseUrl), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to load incidents");
    }

    const payload = await response.json();
    incidents = payload.incidents ?? [];
  } catch (error) {
    fetchError = "Unable to load incidents. Re-authenticate and try again.";
  }
  const roles = getUserRoles(user);

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Incident Control Room</p>
          <h1 className="page-title">Incident Queue</h1>
          <p className="subtitle">Access: {roles.join(", ")}</p>
        </div>
        <div className="top-actions">
          <Link href="/" className="button secondary">
            Dashboard
          </Link>
          <LogoutButton />
        </div>
      </header>

      <main className="card">
        <div className="card-header">
          <h2>Live Incidents</h2>
        </div>
        {fetchError ? (
          <p className="muted-text">{fetchError}</p>
        ) : (
          <div className="incident-table">
            <div className="incident-row incident-header">
              <span>ID</span>
              <span>Title</span>
              <span>Severity</span>
              <span>Status</span>
            </div>
            {incidents.map((incident) => (
              <Link
                key={incident.id}
                href={`/incidents/${incident.id}`}
                className="incident-row"
              >
                <span>{incident.id}</span>
                <span>{incident.title}</span>
                <span className={`pill ${incident.severity}`}>
                  {incident.severity.toUpperCase()}
                </span>
                <span>{incident.status}</span>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
