// FR-011, NFR-SEC-L01 (SC-011; threats T-08, PV-01): one log line per request, and no line that could identify a person or replay a token.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { StdoutAuthLog, toLogLine } from "../../services/bff/src/logging/stdout-auth-log";
import { bearer, issueToken, startBackendForTest, type BackendHarness } from "../helpers/backend-harness";
import {
  makePkcePair,
  openAuthorize,
  readSignInHandle,
  startIdentityMockForTest,
  submitSignIn,
  type IdentityMockHarness,
} from "../helpers/identity-mock-harness";
import { miniAccountObjectId } from "../helpers/mini-identity-seed";

let identity: IdentityMockHarness;
let backend: BackendHarness;
beforeAll(async () => {
  identity = await startIdentityMockForTest();
  backend = await startBackendForTest({ identity });
});
afterAll(async () => {
  await backend.close();
  await identity.close();
});

describe("the backend's sign-in log", () => {
  it("writes exactly one line per request, with the allowed fields only", async () => {
    const before = backend.log.entries.length;
    const requests: Array<Record<string, string> | undefined> = [
      bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })),
      bearer(await issueToken(identity, { userPrincipalName: "test.user02@evo-sim.example" })),
      bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example", lifetimeSeconds: -120 })),
      undefined,
      { "x-request-id": "not-a-uuid" },
    ];
    for (const headers of requests) await backend.request("/api/me", { headers });

    const written = backend.log.entries.slice(before);
    expect(written).toHaveLength(requests.length);
    for (const entry of written) {
      expect(["sign_in.succeeded", "request.refused"]).toContain(entry.eventType);
      expect(entry.requestId).toMatch(/^[0-9a-f-]{36}$/);
      expect(entry.mode).toBe("simulated");
      expect(Object.keys(entry).every((key) => ["eventType", "outcome", "reason", "requestId", "objectId", "mode"].includes(key))).toBe(true);
      if (entry.outcome === "refused") {
        expect(entry.reason).toBeTruthy();
        expect(entry.objectId).toBeUndefined();
      } else {
        expect(entry.objectId).toBe(miniAccountObjectId(1));
      }
    }
  });

  it("no line holds a token, an @ sign, a display name or a user principal name", async () => {
    const jwt = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" });
    await backend.request("/api/me", { headers: bearer(jwt) });
    await backend.request("/api/me", { headers: bearer(`${jwt.slice(0, -3)}xyz`) });
    for (const entry of backend.log.entries) {
      const line = toLogLine(entry);
      expect(line).not.toContain("eyJ");
      expect(line).not.toContain("@");
      expect(line).not.toContain("Test User 01");
      expect(line).not.toContain("test.user01");
    }
  });

  it("the standard-output adapter writes only the allowed fields, even from an entry with extra ones", () => {
    const lines: string[] = [];
    const log = new StdoutAuthLog((line) => lines.push(line));
    log.write({
      eventType: "sign_in.succeeded", outcome: "succeeded", requestId: "6f1d6a3e-5b0e-4a63-8f0c-0d3a8a5d9c11", objectId: "oid-1", mode: "simulated",
      // Not part of the entry's type; a careless later change might add them.
      ...({ userPrincipalName: "test.user01@evo-sim.example", displayName: "Test User 01", jwt: "eyJabc" } as object),
    });
    expect(Object.keys(JSON.parse(lines[0])).sort()).toEqual(["eventType", "mode", "objectId", "outcome", "requestId"]);
    expect(lines[0]).not.toMatch(/eyJ|@|Test User/);
  });
});

describe("the identity mock's record of refused sign-ins", () => {
  async function refusedSignIn(tenantKey: string, form: { action: "sign_in" | "cancel"; userPrincipalName?: string }) {
    const requestIdentifier = crypto.randomUUID();
    const page = await openAuthorize(identity, tenantKey, makePkcePair().challenge, { "client-request-id": requestIdentifier });
    await submitSignIn(identity, tenantKey, readSignInHandle(page), form);
    return requestIdentifier;
  }

  it("holds one entry for each refused sign-in, with outcome, error code and request identifier, and never the account name", async () => {
    const cancelled = await refusedSignIn("evo-sim", { action: "cancel" });
    const disabled = await refusedSignIn("evo-sim", { action: "sign_in", userPrincipalName: "test.user03@evo-sim.example" });
    const otherTenant = await refusedSignIn("evo-sim", { action: "sign_in", userPrincipalName: "test.user04@gov-sim.example" });

    const status = await identity.request("/runs/default/status", { headers: { authorization: `Bearer ${identity.controlCredential}` } });
    const log = status.json().requestLog as Array<{ requestIdentifier: string; operationId: string; outcome: string; errorCode?: number }>;
    const refusals = log.filter((entry) => entry.operationId === "submitSignIn" && entry.outcome !== "signed_in");
    const forId = (id: string) => refusals.filter((entry) => entry.requestIdentifier === id);

    expect(forId(cancelled)).toEqual([expect.objectContaining({ outcome: "cancelled" })]);
    expect(forId(disabled)).toEqual([expect.objectContaining({ outcome: "refused_disabled_account", errorCode: 50057 })]);
    expect(forId(otherTenant)).toEqual([expect.objectContaining({ outcome: "refused_other_tenant", errorCode: 50020 })]);
    for (const needle of ["test.user03", "test.user04", "gov-sim.example", "@"]) expect(status.text).not.toContain(needle);
  });
});
