import { createRemoteJWKSet, jwtVerify, JWTPayload } from "jose";
import { NextResponse } from "next/server";
import { parseRoles, ROLE_CLAIM, Role } from "@/lib/roles";

type AuthContext = {
  payload: JWTPayload;
  roles: Role[];
  subject: string;
};

class AuthError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const issuer =
  process.env.AUTH0_ISSUER_BASE_URL ??
  (process.env.AUTH0_DOMAIN
    ? `https://${process.env.AUTH0_DOMAIN}`
    : undefined);

const audience = process.env.AUTH0_AUDIENCE;

const jwks = issuer
  ? createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`))
  : null;

export async function authenticateRequest(request: Request): Promise<AuthContext> {
  if (!issuer || !audience || !jwks) {
    throw new AuthError("Auth configuration missing", 500);
  }

  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    throw new AuthError("Missing bearer token", 401);
  }

  const token = header.slice("Bearer ".length);
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer,
      audience,
    });

    return {
      payload,
      roles: parseRoles(payload[ROLE_CLAIM]),
      subject: String(payload.sub ?? "unknown"),
    };
  } catch (error) {
    throw new AuthError("Invalid access token", 401);
  }
}

export function requireRoles(auth: AuthContext, allowed: Role[]) {
  const hasAllowedRole = allowed.some((role) => auth.roles.includes(role));
  if (!hasAllowedRole) {
    throw new AuthError("Insufficient role", 403);
  }
}

export function handleAuthError(error: unknown) {
  if (error instanceof AuthError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
