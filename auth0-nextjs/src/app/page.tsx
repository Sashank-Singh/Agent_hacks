import Link from "next/link";
import { auth0 } from "@/lib/auth0";
import { getAppBaseUrl } from "@/lib/base-url";
import { getUserRoles, hasRole } from "@/lib/roles";
import LoginButton from "@/components/LoginButton";
import LogoutButton from "@/components/LogoutButton";
import Profile from "@/components/Profile";
import TriggerFaultButton from "@/components/TriggerFaultButton";

export default async function Home() {
  const session = await auth0.getSession();
  const user = session?.user as Record<string, unknown> | undefined;

  if (!user) {
    return (
      <div className="app-container">
        <div className="main-card-wrapper">
          <h1 className="main-title">Incident Control Room</h1>
          <div className="action-card">
            <p className="action-text">
              Log in to access live incident telemetry and response tools.
            </p>
            <LoginButton />
          </div>
        </div>
      </div>
    );
  }

  const roles = getUserRoles(user);
  const isEngineer = hasRole(user, "engineer");
  const baseUrl = getAppBaseUrl();

  let metrics = null;
  try {
    const { token } = await auth0.getAccessToken({
      audience: process.env.AUTH0_AUDIENCE,
    });
    const response = await fetch(new URL("/api/metrics", baseUrl), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (response.ok) {
      const payload = await response.json();
      metrics = payload.metrics;
    }
  } catch (error) {
    metrics = null;
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">Incident Control Room</p>
          <h1 className="page-title">Ops Pilot</h1>
          <p className="subtitle">Secure response console</p>
        </div>
        <div className="top-actions">
          <Link href="/incidents" className="button primary">
            View Incidents
          </Link>
          <LogoutButton />
        </div>
      </header>

      <main className="dashboard-grid">
        <section className="card span-2">
          <div className="card-header">
            <h2>Active Posture</h2>
            <span className="badge">{roles.join(", ") || "no roles"}</span>
          </div>
          <p className="card-body">
            Track incident health, response latency, and execution authority from
            this single pane.
          </p>
          <div className="metrics-grid">
            <div className="metric">
              <span>Total</span>
              <strong>{metrics?.total ?? "n/a"}</strong>
            </div>
            <div className="metric">
              <span>Open</span>
              <strong>{metrics?.open ?? "n/a"}</strong>
            </div>
            <div className="metric">
              <span>Sev 1</span>
              <strong>{metrics?.sev1 ?? "n/a"}</strong>
            </div>
            <div className="metric">
              <span>Sev 2</span>
              <strong>{metrics?.sev2 ?? "n/a"}</strong>
            </div>
            <div className="metric">
              <span>Sev 3</span>
              <strong>{metrics?.sev3 ?? "n/a"}</strong>
            </div>
          </div>
          {isEngineer ? (
            <TriggerFaultButton />
          ) : (
            <p className="muted-text">
              Managers have read-only access. Request execution from an engineer.
            </p>
          )}
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Operator Profile</h2>
          </div>
          <Profile />
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Quick Links</h2>
          </div>
          <div className="link-list">
            <Link href="/incidents">Incident Queue</Link>
            <Link href="/incidents/inc-1001">Sev-1 Drill</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
