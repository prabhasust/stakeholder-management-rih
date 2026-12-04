// T120 (FR-011, US6; quickstart §4): a backend started the way `npm run start:local` starts it serves F-006's routes
// in simulated mode. The system is started in this process, no shell. The identity seed is a test seed, written when
// the generated one was refused for want of a review (GEN-009, FR-033); the test seed holds the mini seed's
// accounts plus one seeded hub user with the groups the identity seed gives that user. Its object id is the user's
// hub user id, so the records mock holds a token for it. Also covers the background service's simulated start (T120,
// implementation-notes round 5 item 15): its job actions are decided by F-006, not refused for want of a source.
// Synthetic data only.
// F-013 T015: the backend and the background service are started through the shared helper, which starts what
// `npm run start:local` starts; the helper moves the profile's identity addresses to its free identity port itself.
import { randomUUID } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { seededGroupsOfRole } from "../support/seeded-access-settings";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { bearer } from "../helpers/backend-harness";
import { sendRequest } from "../helpers/identity-mock-harness";
import { buildMiniIdentitySeed, pickupGroupRecords } from "../helpers/mini-identity-seed";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

/** The mini seed's account with no hub group (account 2). */
const NO_HUB_GROUP_ADDRESS = "test.user02@evo-sim.example";
/** The address the test seed gives the seeded hub user. */
const SEEDED_USER_ADDRESS = "test.user05@evo-sim.example";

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
  const engager = seededUsers().find((user) => user.roles.includes("engager")) as SeededUser;
  let suite: StartedSystem | undefined;

  beforeEach(() => { suite = undefined; });
  afterEach(async () => {
    await suite?.stop();
    suite = undefined;
  });

  async function startSuite(): Promise<StartedSystem> {
    // The helper is the test harness, so it may take a test identity seed.
    return startSystem({ write: () => undefined, identitySeedPath: writeSeedWithSeededUser(engager) });
  }

  async function myAccessAs(running: StartedSystem, address: string) {
    const issued = await sendRequest(running.certificate, `${running.addresses["identity-mock"]}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${running.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: address }),
    });
    expect(issued.status).toBe(201);
    return sendRequest(running.certificate, `${running.addresses.backend}/api/v1/me/access`, { headers: bearer(issued.json()["accessToken"]) });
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
  it("fr_025 a hub administrator mock bearer of the started service passes F-006's job-action decision (not 401 or 403)", async () => {
    // The command prints no bearer (F-013 TS-01); the helper hands the test the same bearer `start:background` prints.
    const system = await startSystem({ write: () => undefined });
    try {
      const administratorBearer = system.background.issueBearer("hub-administrator", "user-admin-1", seededGroupsOfRole("hub_administrator"));
      const reply = await fetch(`${system.addresses["background-service"]}/v1/jobs/synthetic-test-job/runs`, {
        method: "POST", headers: { authorization: `Bearer ${administratorBearer}`, "idempotency-key": `t120-${randomUUID()}` },
      });
      // 202 starts a run; 409 run-active means the start-up schedule already holds one. Both come only after the
      // decision allowed the caller; a refusal is 403 not-hub-administrator (routes.ts startJob).
      expect([202, 409]).toContain(reply.status);
    } finally {
      await system.stop();
    }
  });
});
