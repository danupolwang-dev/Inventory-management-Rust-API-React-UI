// Reads the role out of the JWT payload. The signature is still verified by
// the backend on every request; this is only used to shape the UI.
export function getRoleFromToken(token: string | null): string | null {
  if (!token) return null;

  const payload = token.split(".")[1];

  if (!payload) return null;

  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));

    const claims = JSON.parse(json) as { role?: string };

    return claims.role ?? null;
  } catch {
    return null;
  }
}
