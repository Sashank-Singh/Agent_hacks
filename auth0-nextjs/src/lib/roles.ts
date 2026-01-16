export type Role = "engineer" | "manager";

export const ROLE_CLAIM = "https://opspilot/roles";

export function parseRoles(value: unknown): Role[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((role): role is Role =>
    role === "engineer" || role === "manager"
  );
}

export function getUserRoles(user: Record<string, unknown> | null | undefined) {
  if (!user) {
    return [];
  }

  return parseRoles(user[ROLE_CLAIM]);
}

export function hasRole(
  user: Record<string, unknown> | null | undefined,
  role: Role
) {
  return getUserRoles(user).includes(role);
}
