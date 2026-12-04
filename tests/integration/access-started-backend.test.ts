// T120 (FR-011, US6; quickstart §4): a backend started the way `npm run start:local` starts it serves F-006's routes
// in simulated mode. The suite is started with `startLocalSuite`, no shell. The identity seed is a test seed: the
// generated one is refused until a person records its review (GEN-009, FR-033), so the test seed holds the mini seed's
// accounts plus one seeded hub user with the groups the identity seed gives that user. Its object id is the user's
// hub user id, so the records mock holds a token for it. Also covers the background service's simulated start (T120,
// implementation-notes round 5 item 15): its job actions are decided by F-006, not refused for want of a source.
// Synthetic data only.
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { startBackgroundSimulated } from "../../scripts/start-background-simulated";
import { startLocalSuite, type RunningSuite } from "../../scripts/start-local";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { bearer, simulatedProfileJson } from "../helpers/backend-harness";
import { sendRequest } from "../helpers/identity-mock-harness";
import { buildMiniIdentitySeed, pickupGroupRecords } from "../helpers/mini-identity-seed";
import { startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

/** The mini seed's account with no hub group (account 2). */
const NO_HUB_GROUP_ADDRESS = "test.user02@evo-sim.example";
/** The address the test seed gives the seeded hub user. */
const SEEDED_USER_ADDRESS = "test.user05@evo-sim.example";

function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

/** A copy of the simulated fixture profile whose identity addresses use the given port (as local-start.test.ts does). */
function writeProfileForPort(identityPort: number): string {
  const profile = simulatedProfileJson();
  const base = `https://127.0.0.1:${identityPort}/runs/default`;
  profile.identity.trustedIssuer = `${base}/evo-sim/v2.0`;
  profile.identity.metadataUrl = `${base}/evo-sim/v2.0/.well-known/openid-configuration`;
  profile.directoryConnector.tokenUrl = `${base}/evo-sim/oauth2/v2.0/token`;
  profile.directoryConnector.graphBaseUrl = `${base}/graph/v1.0`;
  const path = join(mkdtempSync(join(tmpdir(), "srih-access-start-profile-")), "profile.json");
  writeFileSync(path, JSON.stringify(profile));
  return path;
}

type SeedRecord = Record<string, unknown> & { itemId: string; itemKind: string; mockSeedForm: Record<string, unknown>; realInterfaceForm: Record<string, unknown> };

/**
 * The mini identity seed plus one seeded hub user, its groups and its memberships. The new records copy the shape of
 * the mini seed's own user, group and membership records, so the seed loader checks them the same way.
 */
function writeSeedWithSeededUser(user: SeededUser): string {
  const seed = buildMiniIdentitySeed();
  const records = seed.records as SeedRecord[];
  const firstOfKind = (kind: string) => records.find((record) => record.itemKind === kind) as SeedRecord;
  const userForm = { ...firstOfKind("user").mockSeedForm, id: user.hubUserId, displayName: "Test User 05", surname: "User 05", userPrincipalName: SEEDED_USER_ADDRESS, mail: SEEDED_USER_ADDRESS };
  const added: SeedRecord[] = [{ ...firstOfKind("user"), itemId: "DIR-USER-005", mockSeedForm: userForm, realInterfaceForm: userForm }];
  user.groupIds.forEach((groupId, index) => {
    const number = String(index + 4).padStart(3, "0");
    const groupForm = { id: groupId, displayName: `SIM Seeded Group ${number}` };
    const memberForm = { groupObjectId: groupId, memberObjectId: user.hubUserId };
    added.push({ ...firstOfKind("group"), itemId: `DIR-GROUP-${number}`, mockSeedForm: groupForm, realInterfaceForm: groupForm });
    added.push({ ...firstOfKind("membership"), itemId: `DIR-MEMBER-${number}`, mockSeedForm: memberForm, realInterfaceForm: memberForm });
  });
  // F-009: the backend's pick-up reads every group the profile lists; those not named above are added with no member.
  const held = [...records, ...added].filter((record) => record.itemKind === "group").map((record) => String(record.mockSeedForm.id));
  added.push(...(pickupGroupRecords(held) as SeedRecord[]));
  const path = join(mkdtempSync(join(tmpdir(), "srih-access-start-seed-")), "sys-001.json");
  writeFileSync(path, JSON.stringify({ ...seed, records: [...records, ...added] }));
  return path;
}

describe("T120 a started backend serves F-006's routes in simulated mode (FR-011, quickstart §4)", () => {
  const realWrite = process.stderr.write;
  const hadHarness = process.env.SRIH_TEST_HARNESS;
  const engager = seededUsers().find((user) => user.roles.includes("engager")) as SeededUser;
  let suite: RunningSuite | undefined;

  beforeEach(() => {
    process.stderr.write = (() => true) as typeof process.stderr.write;
    // Only files under tests/ set this variable; it lets the start take a test identity seed.
    process.env.SRIH_TEST_HARNESS = "1";
  });
  afterEach(async () => {
    process.stderr.write = realWrite;
    if (hadHarness === undefined) delete process.env.SRIH_TEST_HARNESS;
    else process.env.SRIH_TEST_HARNESS = hadHarness;
    await suite?.stop();
    suite = undefined;
  });

  async function startSuite(): Promise<RunningSuite> {
    return startLocalSuite({
      profilePath: writeProfileForPort(await freePort()),
      identitySeedPath: writeSeedWithSeededUser(engager),
      ports: { control: await freePort(), backend: await freePort(), flows: await freePort(), records: await freePort(), documents: await freePort() },
    });
  }

  async function myAccessAs(running: RunningSuite, address: string) {
    const certificate = readFileSync(".local/tls/cert.pem");
    const issued = await sendRequest(certificate, `${running.identityUrl}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${running.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: address }),
    });
    expect(issued.status).toBe(201);
    return sendRequest(certificate, `${running.backendUrl}/api/v1/me/access`, { headers: bearer(issued.json()["accessToken"]) });
  }

  it("fr_011 GET /api/v1/me/access gives 200 and the seeded user's roles", async () => {
    suite = await startSuite();
    const reply = await myAccessAs(suite, SEEDED_USER_ADDRESS);
    expect(reply.status).toBe(200);
    expect(reply.json().roles).toEqual(expect.arrayContaining(engager.roles));
  });

  it("fr_011 GET /api/v1/me/access gives 403 to a user with no hub group", async () => {
    suite = await startSuite();
    const reply = await myAccessAs(suite, NO_HUB_GROUP_ADDRESS);
    expect(reply.status).toBe(403);
  });
});

describe("T120 the simulated access services (P6, fail closed)", () => {
  let records: RunningRecordsMock | undefined;
  afterEach(async () => {
    await records?.close();
    records = undefined;
  });

  const claimsOf = (oid: string) => ({ oid }) as VerifiedClaims;

  it("p6 the store token is the signed-in user's own mock token, never the service identity's", async () => {
    records = await startRecordsMock();
    const user = seededUsers()[0];
    const services = createSimulatedAccessServices("simulated", { baseUrl: records.baseUrl, certificatePem: records.certificatePem, run: records.run });
    expect(services?.storeTokenFor(claimsOf(user.hubUserId))).toBe(records.run.tokens[user.hubUserId]);
    expect(services?.storeTokenFor(claimsOf(user.hubUserId))).not.toBe(records.run.serviceToken);
  });

  it("fr_011 a user the records mock holds no token for gets no store token, so the request fails closed", async () => {
    records = await startRecordsMock();
    const services = createSimulatedAccessServices("simulated", { baseUrl: records.baseUrl, certificatePem: records.certificatePem, run: records.run });
    expect(services?.storeTokenFor(claimsOf("0e5a1000-0000-5000-8000-0000000001ff"))).toBeUndefined();
  });

  it("fr_011 outside simulated mode nothing is wired, so every F-006 route stays 503", async () => {
    records = await startRecordsMock();
    const services = createSimulatedAccessServices("sandbox", { baseUrl: records.baseUrl, certificatePem: records.certificatePem, run: records.run });
    expect(services).toBeUndefined();
  });
});

describe("T120 the simulated background service decides job actions with F-006 (FR-025)", () => {
  it("fr_025 the hub administrator token the start prints passes F-006's job-action decision (not 401 or 403)", async () => {
    const written: string[] = [];
    vi.spyOn(process.stderr, "write").mockImplementation(((text: string) => { written.push(text); return true; }) as typeof process.stderr.write);
    const service = await startBackgroundSimulated({ JOB_CONTROL_PORT: String(await freePort()) });
    vi.restoreAllMocks();
    try {
      const administratorBearer = /hub-administrator bearer=(\S+)/.exec(written.join(""))?.[1] as string;
      const reply = await fetch(`http://127.0.0.1:${service.port}/v1/jobs/synthetic-test-job/runs`, {
        method: "POST", headers: { authorization: `Bearer ${administratorBearer}`, "idempotency-key": `t120-${randomUUID()}` },
      });
      // 202 starts a run; 409 run-active means the start-up schedule already holds one. Both come only after the
      // decision allowed the caller; a refusal is 403 not-hub-administrator (routes.ts startJob).
      expect([202, 409]).toContain(reply.status);
    } finally {
      await service.halt();
    }
  });
});
