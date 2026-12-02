// FR-007, NFR-INT-10, SIM-M365-04, SIM-MCK-18 (threats T-05, T-22): mock tokens work only in simulated mode, at this run's mock.
import { createSign, generateKeyPairSync } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bearer, issueToken, startBackendForTest } from "../helpers/backend-harness";
import { readClaims, startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

const keyRequests = async () => {
  const status = await identity.request("/runs/default/status", { headers: { authorization: `Bearer ${identity.controlCredential}` } });
  return (status.json().requestLog as Array<{ operationId: string }>).filter((entry) => entry.operationId === "getSigningKeys").length;
};

describe("the backend outside simulated mode", () => {
  it("refuses a mock token with 401 mock_token_refused when the issuer's keys are unreachable", async () => {
    // The sandbox fixture names a host that does not exist; the guard must not need it.
    const sandboxJson = JSON.parse(readFileSync("tests/fixtures/environment-profiles/sandbox.json", "utf8"));
    const backend = await startBackendForTest({ changeProfile: (profile) => Object.assign(profile, sandboxJson) });
    try {
      const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })) });
      expect(reply.status).toBe(401);
      expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
      expect(backend.log.entries.at(-1)?.reason).toBe("mock_token_refused");
    } finally {
      await backend.close();
    }
  });

  it("refuses it the same way when the issuer's keys are reachable, and never reads them", async () => {
    const backend = await startBackendForTest({ identity, changeCheckedProfile: (profile) => ({ ...profile, mode: "sandbox" }) });
    try {
      const before = await keyRequests();
      const reply = await backend.request("/api/me", { headers: bearer(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" })) });
      expect(reply.status).toBe(401);
      expect(backend.log.entries.at(-1)?.reason).toBe("mock_token_refused");
      expect(await keyRequests()).toBe(before);
    } finally {
      await backend.close();
    }
  });
});

describe("the identity mock", () => {
  it("refuses a token signed by a foreign key with 401", async () => {
    const foreign = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const claims = readClaims(await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" }));
    const head = encode({ alg: "RS256", typ: "JWT", kid: "MOCK-KEY-evo-sim-1" });
    const body = encode({ ...claims, roles: ["Directory.Read.All"] });
    const signature = createSign("RSA-SHA256").update(`${head}.${body}`).sign(foreign.privateKey).toString("base64url");
    const reply = await identity.request("/runs/default/graph/v1.0/users", { headers: bearer(`${head}.${body}.${signature}`) });
    expect(reply.status).toBe(401);
  });

  it("signs with in-memory keys only: loopback issuer, a MOCK-KEY- key identifier, and no file written by the mock", async () => {
    const jwt = await issueToken(identity, { userPrincipalName: "test.user01@evo-sim.example" });
    const header = JSON.parse(Buffer.from(jwt.split(".")[0], "base64url").toString("utf8"));
    expect(header.kid).toMatch(/^MOCK-KEY-/);
    expect(readClaims(jwt).iss).toMatch(/^https:\/\/127\.0\.0\.1:/);
    for (const name of readdirSync("mocks/identity")) {
      const source = readFileSync(`mocks/identity/${name}`, "utf8");
      expect(source, name).not.toMatch(/writeFile|appendFile|createWriteStream|\.writeSync/);
    }
  });
});
