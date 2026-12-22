// T092 (FR-011, FR-027, FR-036, FS-ACC-10, FS-RPT-04, FS-SOC-05, NFR-RF-01, NFR-RF-04; T-RFP-01, T-RFP-02): the
// ring-fencing pack. Its surface list (tests/security/ring-fencing-surfaces.ts) names every surface that exists, each
// with its role rule, and says each later surface is added by the feature that builds it. The pack runs each team
// scope's seeded users on the seven record surfaces, and calls F-008's end-early route: only the requester ends their
// own elevation; every other role holder gets the not-found reply and the refusal is logged.
// SC-003's 52 canaries (review finding): the 12 N2 canaries above, and the pack's 40. The 19 the records seed holds
// are read by every seeded user they must not reach, on every route; the 21 held only in the Outlook mail and calendar
// seeds are listed with their seed, and stated as not yet covered by any test, since no hub route serves those seeds.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { accessOf, areasFor, canSee, decideAction, JOB_ACTION_TARGET, type RoleId, type UserAccess } from "../../packages/access-model";
import type { TableName } from "../../packages/canonical-model/types";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { storeTableOf } from "../../services/bff/src/access/access-controlled-records";
import { createElevationRoutes } from "../../services/bff/src/api/elevation-routes";
import { startAccessRecords, type AccessRecordsWorld } from "../support/access-backend";
import { createFakePort, createHarness, queuedEvents, REQUESTER, settingsFixture, storeRequest, storeStep } from "../support/elevation-fixtures";
import { seededSettingsStore } from "../support/seeded-access-settings";
import { createTestAuthenticator } from "../support/test-authenticator";
import { answerKeyEntry, changesOfKind, startChangeWorld, type ChangeWorld } from "../support/f009-change-world";
import { documentReach, StaleTokenDocumentStore } from "../support/f009-documents-world";
import { LOGIC_APPS, QUEUE, SERVICE_BUS, WORKFLOW, startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { readClaims } from "../helpers/identity-mock-harness";
import { LATER_SURFACES_RULE, RING_FENCING_SURFACES, seededUsersPerScope } from "./ring-fencing-surfaces";

interface SeedRecord { itemId: string; mockSeedForm: Record<string, unknown> }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: {
    recordVisibility: Array<{ hubUserId: string; recordId: string; visible: boolean }>;
    menuAreas: Array<{ hubUserId: string; areas: string[] }>;
  };
};
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
const N2_PHRASE = /CANARY-N2-(?!RSK-HUB)[A-Z0-9-]+/;

/** The team-scope canary records of the records seed: one phrase each, with its table and id. */
const canaries = seed.records.flatMap((record) => {
  const phrase = JSON.stringify(record.mockSeedForm).match(N2_PHRASE)?.[0];
  if (!phrase) return [];
  const table = tableOfEntitySet(String(record.mockSeedForm["@srih.entitySet"])) as TableName;
  return [{ phrase, table, id: String(record.mockSeedForm[`${storeTableOf(table)}id`]) }];
});

const visible = (hubUserId: string, recordId: string) =>
  key.accessExpectations.recordVisibility.find((row) => row.hubUserId === hubUserId && row.recordId === recordId)?.visible === true;

// ----- the pack's 40 canaries (SC-003 names 52: these 40 and the 12 N2 above; review finding) -----

interface PackCanary { canaryId: string; itemId: string; phrase: string }
const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as { canaries: PackCanary[] };
const SEEDS_FOLDER = "data/synthetic/seeds";
const RECORDS_SEED = "sys-006.json";
const seedTexts = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json")).map((name) => ({ name, text: readFileSync(`${SEEDS_FOLDER}/${name}`, "utf8") }));

/**
 * A canary held only in another system's seed cannot reach a user through the records routes. Each such seed is
 * listed with what covers it; `coveredBy` is null where no hub route serves the seed yet, so the gap is stated.
 */
const PACK_CANARIES_OUTSIDE_RECORDS: Readonly<Record<string, { system: string; coveredBy: string | null; reason: string }>> = {
  "sys-002.json": {
    system: "SYS-002 Outlook mail (CON-02)",
    coveredBy: null,
    reason: "No hub route or mock serves SYS-002 yet; the feature that builds CON-02 adds its surface and this check to the pack (LATER_SURFACES_RULE).",
  },
  "sys-021.json": {
    system: "SYS-021 Outlook calendar (CON-03)",
    coveredBy: null,
    reason: "No hub route or mock serves SYS-021 yet; the feature that builds CON-03 adds its surface and this check to the pack (LATER_SURFACES_RULE).",
  },
};

/** The seeds whose text holds the phrase. */
const seedsHolding = (phrase: string) => seedTexts.filter((seedText) => seedText.text.includes(phrase)).map((seedText) => seedText.name);

/** The pack canaries the records seed holds: its phrase, with its record's table and id. */
const packCanariesInRecords = plants.canaries.flatMap((plant) => {
  const record = seed.records.find((candidate) => candidate.itemId === plant.itemId && JSON.stringify(candidate.mockSeedForm).includes(plant.phrase));
  if (!record) return [];
  const table = tableOfEntitySet(String(record.mockSeedForm["@srih.entitySet"])) as TableName;
  return [{ canaryId: plant.canaryId, phrase: plant.phrase, table, id: String(record.mockSeedForm[`${storeTableOf(table)}id`]) }];
});
const packCanariesElsewhere = plants.canaries.filter((plant) => !packCanariesInRecords.some((canary) => canary.canaryId === plant.canaryId));

/** Every page a list gives, following the cursor, as one text. */
async function allPages(records: ReturnType<AccessRecordsWorld["recordsFor"]>, table: TableName): Promise<string> {
  const pages: unknown[] = [];
  let cursor: string | undefined;
  do {
    const page = await records.list(table, { pageSize: 100, cursor });
    pages.push(page);
    cursor = page.status === "success" ? page.value.nextCursor : undefined;
  } while (cursor);
  return JSON.stringify(pages);
}

describe("T-RFP-01 the surface list (FR-027, FR-036)", () => {
  it("names exactly the surfaces that exist, F-008's three included, each with its role rule", () => {
    expect(RING_FENCING_SURFACES.map((surface) => surface.id).sort()).toEqual([
      "access-log", "access-report-export", "allowed-areas", "ask-pane", "assistant", "assistant-interface", "background-job-actions", "change-feed", "direct-identifier",
      "export", "f008-access-report", "f008-elevation", "f008-end-early", "held-document-moves", "impact-preview", "list",
      "messaging", "read", "search", "settings",
    ]);
    for (const surface of RING_FENCING_SURFACES) expect(surface.roleRule.length, surface.id).toBeGreaterThan(20);
    expect(RING_FENCING_SURFACES.find((surface) => surface.id === "f008-end-early")?.roleRule).toMatch(/only the requester/i);
  });

  it("says each later surface is added by the feature that builds it, and names seeded users for both team scopes", () => {
    expect(LATER_SURFACES_RULE).toMatch(/feature that builds it/);
    const perScope = seededUsersPerScope();
    expect(perScope.network.length).toBeGreaterThan(0);
    expect(perScope["retail-facing"].length).toBeGreaterThan(0);
  });
});

describe("T-RFP-02 each team scope's seeded users on the seven record surfaces (NFR-RF-01)", () => {
  let world: AccessRecordsWorld;
  beforeAll(async () => { world = await startAccessRecords(); });
  afterAll(async () => { await world.close(); });

  it("read, list, search, direct identifier, change feed and export return no canary the user may not see", async () => {
    const leaks: string[] = [];
    let refusalsChecked = 0;
    for (const [scope, userIds] of Object.entries(seededUsersPerScope())) {
      for (const hubUserId of userIds) {
        const user = key.seededHubUsers.find((candidate) => candidate.hubUserId === hubUserId)!;
        const records = world.recordsFor(user);
        for (const canary of canaries.filter((candidate) => !visible(hubUserId, candidate.id))) {
          refusalsChecked += 1;
          const replies = JSON.stringify([
            await records.read(canary.table, canary.id),
            await records.list(canary.table, { pageSize: 100 }),
            await records.search(canary.phrase),
            await records.changesSince(canary.table),
            await records.exportRows(canary.table, { pageSize: 100 }),
          ]);
          if (replies.includes(canary.phrase)) leaks.push(`${scope} ${hubUserId} ${canary.phrase}`);
        }
      }
    }
    expect(leaks).toEqual([]);
    expect(refusalsChecked).toBeGreaterThan(0);
  }, 300_000);

  it("the allowed-areas answer equals the answer key's menu areas for each scope's users", async () => {
    const read = await createAccessSettingsReader().read(seededSettingsStore());
    if (read.kind !== "complete") throw new Error(`seeded settings should be complete, got ${read.kind}`);
    for (const userIds of Object.values(seededUsersPerScope())) {
      for (const hubUserId of userIds) {
        const user = key.seededHubUsers.find((candidate) => candidate.hubUserId === hubUserId)!;
        const expected = key.accessExpectations.menuAreas.find((row) => row.hubUserId === hubUserId)!.areas;
        expect([...areasFor(accessOf(user.groupIds, read, hubUserId)).areas].sort(), hubUserId).toEqual([...expected].sort());
      }
    }
  });
});

describe("T-RFP-02 the 52 canaries of SC-003: the pack's 40 and the 12 N2 (NFR-RF-01, Story 2 scenario 5)", () => {
  let world: AccessRecordsWorld;
  beforeAll(async () => { world = await startAccessRecords(); });
  afterAll(async () => { await world.close(); });

  it("accounts for all 52: each pack canary is held by the records seed or by a listed seed with what covers it", () => {
    expect(plants.canaries).toHaveLength(40);
    expect(canaries).toHaveLength(12);
    const unaccounted = packCanariesElsewhere.filter((plant) => {
      const holders = seedsHolding(plant.phrase);
      return holders.length === 0 || holders.includes(RECORDS_SEED) || holders.some((holder) => !(holder in PACK_CANARIES_OUTSIDE_RECORDS));
    });
    expect(unaccounted.map((plant) => plant.canaryId)).toEqual([]);
    // Stated so a change in placement is seen: 19 in the records seed; the other 21 in the Outlook mail and calendar
    // seeds, which no hub route serves yet.
    expect(packCanariesInRecords).toHaveLength(19);
    const heldBy = (name: string) => packCanariesElsewhere.filter((plant) => seedsHolding(plant.phrase).join() === name).length;
    expect([heldBy("sys-002.json"), heldBy("sys-021.json")]).toEqual([9, 12]);
  });

  it("returns no pack canary to any seeded user it must not reach, by read, list, search, change feed or export", async () => {
    const leaks: string[] = [];
    let refusalsChecked = 0;
    for (const user of key.seededHubUsers) {
      const records = world.recordsFor(user);
      const hiddenCanaries = packCanariesInRecords.filter((canary) => !visible(user.hubUserId, canary.id));
      const tablesSeen = new Map<TableName, string>();
      for (const canary of hiddenCanaries) {
        refusalsChecked += 1;
        if (!tablesSeen.has(canary.table)) {
          tablesSeen.set(canary.table, await allPages(records, canary.table) + JSON.stringify(await records.changesSince(canary.table)));
        }
        const replies = tablesSeen.get(canary.table) + JSON.stringify([
          await records.read(canary.table, canary.id),
          await records.search(canary.phrase),
          await records.exportRows(canary.table, { where: { id: canary.id } }),
        ]);
        if (replies.includes(canary.phrase)) leaks.push(`${user.hubUserId} ${canary.canaryId}`);
      }
    }
    expect(leaks).toEqual([]);
    // 562 (user, canary) pairs of the 44 seeded users and 19 canaries, read from the answer key; stated so a change is seen.
    expect(refusalsChecked).toBe(562);
  }, 600_000);

  it("still returns a pack canary to a user who may see it, so the check above is not vacuous", async () => {
    const canary = packCanariesInRecords[0];
    const reader = key.seededHubUsers.find((user) => visible(user.hubUserId, canary.id))!;
    const read = await world.recordsFor(reader).read(canary.table, canary.id);
    expect(JSON.stringify([read, await world.recordsFor(reader).search(canary.phrase)])).toContain(canary.phrase);
  });

  it("names the seeds the records routes cannot reach, and states which have no covering test yet", () => {
    expect(Object.entries(PACK_CANARIES_OUTSIDE_RECORDS).map(([name, coverage]) => [name, coverage.coveredBy])).toEqual([["sys-002.json", null], ["sys-021.json", null]]);
  });
});

describe("T-RFP-02 F-008's end early: only the requester (tasks feedback 1 item 7)", () => {
  const ROLES: readonly RoleId[] = [
    "engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin",
  ];
  let server: Server;
  let base: string;
  const harness = createHarness();

  beforeAll(async () => {
    // One credential per role, each a seeded holder of that role who is not the requester; plus the requester.
    const callers: Record<string, { directoryId: string; roles: string[] }> = { requester: { directoryId: REQUESTER, roles: ["support_admin"] } };
    for (const role of ROLES) {
      const holder = key.seededHubUsers.find((user) => user.roles.includes(role))!;
      callers[role] = { directoryId: holder.hubUserId, roles: [role] };
    }
    const routes = createElevationRoutes({
      ...harness.deps, authenticator: createTestAuthenticator(callers), port: createFakePort(),
      settings: { ...settingsFixture, elevationRetentionYears: 7 }, rateLimit: { maxCalls: 1000, windowSeconds: 60 }, idempotencyWindowSeconds: 86_400,
    });
    server = createServer((request, response) => {
      void routes(request, response).then((handled) => { if (!handled) { response.statusCode = 404; response.end(); } });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => { await new Promise((resolve) => server.close(resolve)); });

  const end = (requestId: string, credential: string) => fetch(`${base}/v1/elevation-requests/${requestId}/end`, {
    method: "POST", headers: { authorization: `Bearer ${credential}`, "idempotency-key": crypto.randomUUID(), "x-correlation-id": crypto.randomUUID() },
  });

  it("refuses a holder of each of the nine roles with the not-found reply and logs each refusal; the requester ends it", async () => {
    const request = await storeRequest(harness.deps.store);
    await storeStep(harness.deps.store, request.requestId, "approved", 0, { toolDecidedAt: request.submittedAt });
    await storeStep(harness.deps.store, request.requestId, "started", 0);

    for (const role of ROLES) {
      const before = (await queuedEvents(harness.outbox)).length;
      expect((await end(request.requestId, role)).status, role).toBe(404);
      const added = (await queuedEvents(harness.outbox)).slice(before).map((entry) => entry.event);
      expect(added.map((event) => event.type), role).toEqual(["access.denied"]);
    }
    expect((await end(request.requestId, "requester")).status).toBe(200);
  });
});

// ----- F-009 T040 (TS-F009-RFP-01; FR-005, NFR-RF-01): a mover case for every surface -----
// The pack's two movers (change records CHG-SIM-004 and -005) play their change; after the next directory read, with
// a new token, every surface is asked on the groups the backend confirmed. A surface that shows an item of the old
// scope fails the test. Records come from F-006's access world (tests/support/f009-change-world.ts), whose change
// feed returns every record so the second check is what drops the old scope. Each surface in the list must have a
// mover check here: a surface added later without one fails "every surface has a mover case".

type MoverCheck = (mover: MoverWorld) => Promise<string[]>;
interface MoverWorld { world: ChangeWorld; directoryObjectId: string; token: string; oldScopes: string[]; oldIds: string[]; access: UserAccess }

/**
 * The replies of a messaging route and the workflow route to one token. The mover's own pack token is a fake
 * verifier's, so the messaging check signs one with the identity mock the messaging mock really trusts.
 */
async function messagingStatuses(tokenOf: (harness: MessagingHarness) => Promise<{ queue: string; workflow: string }>): Promise<number[]> {
  const harness = await startMessagingHarness();
  try {
    const tokens = await tokenOf(harness);
    const queue = await harness.call("POST", `${QUEUE}/messages/head`, { token: tokens.queue });
    const workflow = await harness.call("POST", WORKFLOW, {
      token: tokens.workflow, headers: { "content-type": "application/json", "x-ms-client-tracking-id": "MSG-RFP-1" }, body: "{}",
    });
    return [queue.status, workflow.status];
  } finally {
    await harness.close();
  }
}

/** A user token of the identity mock for this person, asking for each interface's own audience. */
const userTokens = (directoryObjectId: string) => async (harness: MessagingHarness) => {
  const sign = async (audience: string) => {
    const claims = readClaims(await harness.tokenFor(audience));
    const keys = harness.identity.mock.stateFor(harness.identity.runId).keys;
    return keys.sign("evo-sim", { ...claims, idtyp: undefined, appid: undefined, oid: directoryObjectId, sub: directoryObjectId, scp: "access_as_user" });
  };
  return { queue: await sign(SERVICE_BUS), workflow: await sign(LOGIC_APPS) };
};

/** The ids the records surfaces returned that belong to the old scope. */
const oldOf = (mover: MoverWorld, ids: string[]) => ids.filter((id) => mover.oldIds.includes(id));

async function recordsOf(mover: MoverWorld) {
  const asked = await mover.world.recordsFor(mover.token);
  if ("refused" in asked) throw new Error("the mover's new token was refused");
  return asked.records;
}

/** A role-gated surface: the mover's confirmed roles must not hold any role that opens it. */
const roleGated = (roles: readonly RoleId[]): MoverCheck => async (mover) =>
  mover.access.roles.filter((role) => roles.includes(role)).map((role) => `holds ${role}`);

const MOVER_CHECKS: Record<string, MoverCheck> = {
  read: async (mover) => {
    const records = await recordsOf(mover);
    const opened: string[] = [];
    for (const id of mover.oldIds) if ((await records.read("interaction", id)).status === "success") opened.push(id);
    return opened;
  },
  "direct-identifier": async (mover) => {
    const records = await recordsOf(mover);
    const answers = await Promise.all(mover.oldIds.map((id) => records.read("interaction", id)));
    // The reply for an old-scope id must be the missing-record reply (AM-04), never the record.
    return answers.flatMap((answer, index) => (answer.status === "failure" && answer.error.category === "not_found" ? [] : [mover.oldIds[index]]));
  },
  list: async (mover) => {
    const listed = await (await recordsOf(mover)).list("interaction", {});
    return oldOf(mover, listed.status === "success" ? listed.value.records.map((record) => record.id) : []);
  },
  search: async (mover) => {
    const found = await (await recordsOf(mover)).search("SyntheticF009");
    return oldOf(mover, found.status === "success" ? found.value.hits.map((hit) => hit.id) : []);
  },
  "change-feed": async (mover) => {
    const changed = await (await recordsOf(mover)).changesSince("interaction");
    return oldOf(mover, changed.status === "success" ? changed.value.changed.map((record) => record.id) : []);
  },
  export: async (mover) => {
    const rows = await (await recordsOf(mover)).exportRows("interaction", {});
    return oldOf(mover, rows.status === "success" ? rows.value.rows.map((record) => record.id) : []);
  },
  // The areas answer names areas, never a scope or a record; it must equal the areas of the mover's confirmed roles.
  "allowed-areas": async (mover) => {
    const areas = [...areasFor(mover.access).areas];
    return areas.filter((area) => mover.oldScopes.some((scope) => area.includes(scope)));
  },
  "access-log": roleGated(["compliance_reviewer"]),
  "access-report-export": roleGated(["compliance_reviewer"]),
  settings: roleGated(["hub_administrator"]),
  "impact-preview": roleGated(["hub_administrator"]),
  // A held move is visible only to someone who sees both its old and new scope: the mover now sees no level of the old one.
  "held-document-moves": async (mover) =>
    mover.oldScopes.flatMap((scope) => (["general", "sensitive", "restricted"] as const).filter((level) => canSee(mover.access, scope as "network", level)).map((level) => `${scope} ${level}`)),
  "background-job-actions": async (mover) => (decideAction(mover.access, "edit", JOB_ACTION_TARGET).allowed ? ["job action allowed"] : []),
  "f008-elevation": roleGated(["support_admin"]),
  "f008-access-report": roleGated(["compliance_reviewer"]),
  // Ending an elevation is the requester's alone (T-RFP-02 above); a move gives no elevation to end.
  "f008-end-early": roleGated(["support_admin"]),
  // F-019: the assistant's source check reads each cited record through the same F-006 read as `read` above (SCK-02),
  // so an old-scope record the mover cites is withheld exactly when that read refuses it. The started-system case is
  // T-MOV-01 (tests/integration/assistant-mover.test.ts).
  assistant: async (mover) => MOVER_CHECKS.read(mover),
  // F-028: every source link in the pane opens a record page, which is the same F-006 read as `read` (T-FENCE-05); the
  // pane holds no copy of a record between asks (DEC-F028-05), so a mover sees nothing of the old scope there.
  "ask-pane": async (mover) => MOVER_CHECKS.read(mover),
  // F-029: the interface asks F-019's path as the signed-in user, whose sources are read again as that user (the same F-006 read
  // as `read`), so a mover sees nothing of the old scope there.
  "assistant-interface": async (mover) => MOVER_CHECKS.read(mover),
  // F-040: no person reaches the messaging entities or the workflow, in the old scope or the new (MSG-01).
  messaging: async (mover) => (await messagingStatuses(userTokens(mover.directoryObjectId)))
    .filter((status) => status !== 401).map((status) => `a person's token was answered ${status}`),
};

describe("TS-F009-RFP-01 FR-005 NFR-RF-01 a mover case for every ring-fencing surface", () => {
  it("TS-F009-RFP-01 every surface in the list has a mover check", () => {
    expect(Object.keys(MOVER_CHECKS).sort()).toEqual(RING_FENCING_SURFACES.map((surface) => surface.id).sort());
  });

  it("TS-F009-RFP-01 F-040 the messaging refusals are not vacuous: CON-22's own token is answered", async () => {
    const own = async (harness: MessagingHarness) => ({ queue: await harness.tokenFor(SERVICE_BUS), workflow: await harness.tokenFor(LOGIC_APPS) });
    expect(await messagingStatuses(own)).toEqual([201, 202]);
  }, 60_000);

  for (const change of changesOfKind("mover")) {
    it(`TS-F009-RFP-01 FR-005 ${change.changeId}: after the next read no surface returns an item of the old scope (documents included)`, async () => {
      const world = await startChangeWorld({ changes: [change] });
      try {
        world.accessWorld.store.changeFeedReturnsAll = true;
        world.at(0);
        expect((await world.pickup.runNow()).kind).toBe("succeeded");
        const expected = answerKeyEntry(change.changeId);
        const oldScopes = expected.expectedBefore.scopes.filter((scope) => !expected.expectedAfterHour!.scopes.includes(scope));
        const oldIds = world.records.filter((record) => oldScopes.includes(record.scope)).map((record) => record.id);
        world.at(5);
        await world.playThenRead(change);
        world.at(16);
        const token = world.tokenFor(change.directoryObjectId);
        const asked = await world.recordsFor(token);
        if ("refused" in asked) throw new Error("the mover's new token was refused");
        const read = await createAccessSettingsReader().read(seededSettingsStore());
        if (read.kind !== "complete") throw new Error(`seeded settings should be complete, got ${read.kind}`);
        const mover: MoverWorld = { world, directoryObjectId: change.directoryObjectId, token, oldScopes, oldIds, access: accessOf(asked.confirmedGroups, read, change.directoryObjectId) };

        const leaks: Record<string, string[]> = {};
        for (const surface of RING_FENCING_SURFACES) {
          const found = await MOVER_CHECKS[surface.id](mover);
          if (found.length > 0) leaks[surface.id] = found;
        }
        // Documents: F-007's gateway is a surface too (LATER_SURFACES_RULE), checked on the confirmed groups.
        const store = new StaleTokenDocumentStore();
        const documents = await documentReach(world, store, token);
        const oldDocuments = store.idsIn(oldScopes);
        const documentLeaks = [...documents.listed, ...documents.opened, ...documents.downloaded].filter((id) => oldDocuments.includes(id));
        if (documentLeaks.length > 0) leaks.documents = documentLeaks;
        expect(leaks).toEqual({});
        // Not vacuous: the new scope's records still come back on the record surfaces.
        expect((await (await recordsOf(mover)).list("interaction", {})).status).toBe("success");
        expect(mover.access.scopes).toEqual(expected.expectedAfterHour!.scopes);
      } finally {
        await world.close();
      }
    });
  }
});
