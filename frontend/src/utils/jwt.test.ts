import { describe, expect, it } from "vitest";

import { getRoleFromToken } from "./jwt";

function makeToken(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.signature`;
}

describe("getRoleFromToken", () => {
  it("returns null without a token", () => {
    expect(getRoleFromToken(null)).toBeNull();
  });

  it("reads the role from the payload", () => {
    const token = makeToken({ sub: "1", role: "ADMIN", exp: 0 });

    expect(getRoleFromToken(token)).toBe("ADMIN");
  });

  it("returns null for a malformed token", () => {
    expect(getRoleFromToken("not.a.jwt")).toBeNull();
  });
});
