// T052 (FR-019 item 10, FR-026, FR-028, FR-029, FS-ACC-10, NFR-SEC-A05, NFR-RF-03, F-008 FR-030): a UST support
// administrator reaches business records and documents only while an approved elevation is active, and only what it
// opens; access ends at the approved or early end, whatever the directory still says.
//
// Source of each case: the pack's elevation items in the answer key (`ELV-SIM-001` approved, `-002` overlap, `-003`
// removal fails, `-004` never approved; FR-019 item 10). ELV-01 starts from the generated scenario file that carries
// its item id (T048, `tests/scenarios/f009/elevation-never-approved.yaml`); the engine run of every elevation file
// is T046's.
//
// What runs: F-006's AccessControlledRecords over the in-memory store (tests/support/access-world.ts) and F-007's
// documents gateway over the counting document store (tests/support/f009-documents-world.ts), each given the support
// access step (T055). In most cases F-008's active-elevation check is played by a window check built from the answer
// key, so each case can stand at any minute. The last block (ELV-03 events, ELV-05 alert) uses F-008's own elevation
// record, `hasActiveElevation`, the privileged access mock and the monitoring mock (tests/support/elevation-world.ts).
// Synthetic data only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { Sensitivity } from "../../packages/access-model";
import { hasActiveElevation } from "../../packages/security-domain/src/elevation/active-check";
import { endElevationEarly } from "../../packages/security-domain/src/elevation/end-early";
import { createOutboxSecurityEventSender } from "../../services/bff/src/access/security-event-outbox-sender";
import { sendAccessEvents } from "../../services/bff/src/access/security-events";
import { createDocumentsGateway } from "../../services/bff/src/documents/documents-gateway";
import { confirmMembership } from "../../services/bff/src/directory-access/confirm-membership";
import type { MembershipRecord } from "../../services/bff/src/directory-access/membership-record";
import type { ActiveElevationCheck } from "../../services/bff/src/directory-access/support-access";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { AccessWorld } from "../support/access-world";
import { answerKeyEntry, SEARCH_WORD, type ExpectedAccess } from "../support/f009-change-world";
import { StaleTokenDocumentStore } from "../support/f009-documents-world";
import { APPROVER, createElevationWorld, GROUPS, validBody, type ElevationWorld } from "../support/elevation-world";
import { seededGroupsOfRole } from "../support/seeded-access-settings";

const SCOPES = ["network", "retail-facing"] as const;
const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const SUPPORT_GROUPS = seededGroupsOfRole("support_admin", true);
const OWNER = "0e5a1000-0000-5000-8000-0000000000aa";
const T0 = new Date("2026-12-04T09:00:00.000Z").getTime();
const MINUTE = 60_000;
const APPROVED_FROM = 10;
const APPROVED_END = 70;

interface Window { from: number; to: number; scopes: string[]; levels: Sensitivity[] }

/** F-008's check, as the answer key says it answers: active inside each window, opening the union (P-05). */
function windowCheck(windows: Window[]): ActiveElevationCheck & { asked: Date[]; failing: boolean } {
  const check = Object.assign(async (_id: string, at: Date) => {
    check.asked.push(at);
    if (check.failing) throw new Error("the elevation store cannot be read");
    const open = windows.filter((window) => at.getTime() >= T0 + window.from * MINUTE && at.getTime() < T0 + window.to * MINUTE);
    return {
      active: open.length > 0,
      scopes: [...new Set(open.flatMap((window) => window.scopes))].sort(),
      levels: LEVELS.filter((level) => open.some((window) => window.levels.includes(level))),
    };
  }, { asked: [] as Date[], failing: false });
  return check;
}

/** The window an answer-key entry describes: its `expectedDuring` scopes and clearance, from minute 10 to 70. */
function windowOf(expected: ExpectedAccess, from = APPROVED_FROM, to = APPROVED_END): Window {
  return { from, to, scopes: expected.scopes, levels: expected.clearance as Sensitivity[] };
}

let world: AccessWorld;
let documentStore: StaleTokenDocumentStore;
let minute = 0;
const clock = { now: () => new Date(T0 + minute * MINUTE) };
const recordIds = new Map<string, { scope: string; sensitivity: Sensitivity }>();

beforeEach(() => {
  world = new AccessWorld();
  world.store.searchFindsSubjects = true;
  documentStore = new StaleTokenDocumentStore();
  recordIds.clear();
  minute = 0;
  for (const scope of SCOPES) {
    for (const sensitivity of LEVELS) {
      const id = world.store.put("interaction", {
        scope, sensitivity, responsiblePerson: OWNER, subject: `${SEARCH_WORD} ${scope} ${sensitivity} record`,
        interactionType: "meeting", occurredAt: "2026-11-02T00:00:00.000Z",
        // Confirmed on purpose (F-016 CR-F016-02 A): another user's draft is missing to every reader, and these tests
        // are about scope and level.
        status: "confirmed",
      });
      recordIds.set(id, { scope, sensitivity });
    }
  }
});

const idsWhere = (scopes: readonly string[], levels: readonly string[]) =>
  [...recordIds].filter(([, place]) => scopes.includes(place.scope) && levels.includes(place.sensitivity)).map(([id]) => id).sort();

/** What the administrator reaches now: records by list, search and direct link, and documents by list and open. */
async function reachOf(administrator: string, check: ActiveElevationCheck) {
  world.supportAccess = { check, clock };
  const records = world.recordsFor({
    objectId: administrator, tokenGroups: SUPPORT_GROUPS, requestId: randomUUID(),
    signedInUser: { reference: administrator, token: `test-only-token-${administrator}` },
  });
  const listed = await records.list("interaction", {});
  const found = await records.search(SEARCH_WORD);
  const opened: string[] = [];
  const refusedReads: string[] = [];
  for (const id of recordIds.keys()) {
    const read = await records.read("interaction", id);
    if (read.status === "success") opened.push(id);
    else refusedReads.push(read.error.category);
  }

  const callsBefore = documentStore.calls.length;
  const documents = createDocumentsGateway({
    documents: documentStore.port(), records: createRecordsGateway(world.store.port()),
    sendSecurityEvent: () => undefined, raiseAlert: () => undefined, supportAccess: { check, clock },
  }).forUser({ reference: administrator, token: `test-only-token-${administrator}`, groups: SUPPORT_GROUPS, confirmedGroups: SUPPORT_GROUPS }, randomUUID());
  const documentIds: string[] = [];
  for (const document of documentStore.documents) {
    const details = await documents.readDocumentDetails(document.ref);
    if (details.status === "success") documentIds.push(document.ref.itemId);
  }
  return {
    listed: listed.status === "success" ? listed.value.records.map((record) => record.id).sort() : [],
    listRefused: listed.status === "failure" ? listed.error.category : undefined,
    found: found.status === "success" ? found.value.hits.map((hit) => hit.id).sort() : [],
    opened: opened.sort(), refusedReads, documents: documentIds.sort(), documentCalls: documentStore.calls.length - callsBefore,
  };
}

const recordReads = (administrator: string) =>
  world.events.filter((event) => event.actingUser === administrator && event.action === "read" && event.outcome === "allowed");

describe("TS-F009-ELV-01 never approved: refused everywhere (FS-ACC-10, NFR-RF-03)", () => {
  it("403 on general and restricted records and their documents; 0 records, 0 CON-05 calls, 0 record.read", async () => {
    // The source is the generated scenario file: a request is made and no approval follows.
    const scenario = validateScenario(parseScenarioText(readFileSync("tests/scenarios/f009/elevation-never-approved.yaml", "utf8")));
    expect(scenario.steps.filter((step) => step.event === "pam.request" && step.action === undefined)).toHaveLength(1);
    expect(scenario.steps.filter((step) => step.action === "approve")).toEqual([]);
    const itemId = scenario.trace.find((id) => id.startsWith("ELV-SIM-"))!;
    const entry = answerKeyEntry(itemId);
    expect(entry.change).toBe("elevation_never_approved");
    minute = 30;
    const reach = await reachOf(entry.directoryObjectId, windowCheck([]));
    expect(reach.opened).toEqual([]);
    expect(reach.listed).toEqual([]);
    expect(reach.found).toEqual([]);
    expect(reach.listRefused).toBe("not_allowed");
    expect(new Set(reach.refusedReads)).toEqual(new Set(["not_allowed"]));
    expect(reach.documents).toEqual([]);
    expect(reach.documentCalls).toBe(0);
    expect(recordReads(entry.directoryObjectId)).toEqual([]);
  });
});

describe("TS-F009-ELV-02 approved: exactly the check's scopes and levels; overlap gives the union", () => {
  it.each(["ELV-SIM-001", "ELV-SIM-002"])("%s: during the elevation the administrator reaches what the answer key says, nothing else", async (itemId) => {
    const entry = answerKeyEntry(itemId);
    const during = entry.expectedDuring!;
    // The overlap case: two elevations, one per scope, whose windows overlap (F-008 P-05).
    const windows = itemId === "ELV-SIM-002"
      ? during.scopes.map((scope, index) => ({ ...windowOf(during), scopes: [scope], from: APPROVED_FROM + index * 5 }))
      : [windowOf(during)];
    minute = APPROVED_FROM + 20;
    const reach = await reachOf(entry.directoryObjectId, windowCheck(windows));
    const expected = idsWhere(during.scopes, during.clearance);
    expect(reach.opened).toEqual(expected);
    expect(reach.listed).toEqual(expected);
    expect(reach.found).toEqual(expected);
    expect(reach.documents).toEqual(documentStore.idsIn(during.scopes, during.clearance).sort());
  });
});

describe("TS-F009-ELV-02 CR-F009-04 view only: an elevated support administrator never exports or changes", () => {
  // F-006's reply rule (access-logging-steps.ts `categoryOf`, AM-04): a role with no right to an operation that reads
  // records (export is one) gets the missing-record reply, so nothing shows the records exist. Refused, no rows.
  it("export of business records is refused during the elevation (F-006's not_found reply), with no export logged", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    minute = APPROVED_FROM + 20;
    world.supportAccess = { check: windowCheck([windowOf(entry.expectedDuring!)]), clock };
    const records = world.recordsFor({
      objectId: entry.directoryObjectId, tokenGroups: SUPPORT_GROUPS, requestId: randomUUID(),
      signedInUser: { reference: entry.directoryObjectId, token: `test-only-token-${entry.directoryObjectId}` },
    });
    const exported = await records.exportRows("interaction", {});
    expect(exported.status === "failure" ? exported.error.category : "returned").toBe("not_found");
    expect(world.events.filter((event) => event.actingUser === entry.directoryObjectId && event.action === "export" && event.outcome === "allowed")).toEqual([]);
  });

  it("storing or moving a document is refused not_allowed during the elevation, with 0 CON-05 calls", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    minute = APPROVED_FROM + 20;
    const check = windowCheck([windowOf(entry.expectedDuring!)]);
    const parentId = idsWhere(entry.expectedDuring!.scopes, ["general"])[0];
    const documents = createDocumentsGateway({
      documents: documentStore.port(), records: createRecordsGateway(world.store.port()),
      sendSecurityEvent: () => undefined, raiseAlert: () => undefined, supportAccess: { check, clock },
    }).forUser({ reference: entry.directoryObjectId, token: `test-only-token-${entry.directoryObjectId}`, groups: SUPPORT_GROUPS, confirmedGroups: SUPPORT_GROUPS }, randomUUID());
    const callsBefore = documentStore.calls.length;
    const stored = await documents.storeDocument({
      parent: { table: "interaction", recordId: parentId }, fileName: "note.txt", title: "Synthetic note",
      documentType: "note", documentDate: "2026-12-04", content: Buffer.from("synthetic"),
    });
    const moved = await documents.moveDocument({
      hubDocumentId: randomUUID(), from: documentStore.documents[0].ref, parent: { table: "interaction", recordId: parentId },
    });
    expect(stored.status === "failure" ? stored.error.category : "stored").toBe("not_allowed");
    expect(moved.status === "failure" ? moved.error.category : "moved").toBe("not_allowed");
    expect(documentStore.calls.length - callsBefore).toBe(0);
  });
});

// PR feedback 1, decision 1 (CR-F009-04, FR-026): a support administrator who also holds a hub role with edit, export
// and delete (here the data steward's) gets nothing from that role while elevated. Only the while-elevated view grant
// applies, on the records path and on the documents path.
describe("TS-F009-ELV-02 CR-F009-04 a support administrator who also holds a hub role is view only while elevated", () => {
  const STEWARD_GROUPS = seededGroupsOfRole("data_steward", true);
  const DUAL_GROUPS = [...new Set([...SUPPORT_GROUPS, ...STEWARD_GROUPS])];

  function dualRoleRecords(administrator: string, check: ActiveElevationCheck) {
    world.supportAccess = { check, clock };
    return world.recordsFor({
      objectId: administrator, tokenGroups: DUAL_GROUPS, requestId: randomUUID(),
      signedInUser: { reference: administrator, token: `test-only-token-${administrator}` },
    });
  }

  it("records path: view of the elevation's scopes is allowed; edit and delete are refused not_allowed, export is refused", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    const during = entry.expectedDuring!;
    minute = APPROVED_FROM + 20;
    const records = dualRoleRecords(entry.directoryObjectId, windowCheck([windowOf(during)]));
    const target = idsWhere(during.scopes, ["general"])[0];

    const read = await records.read("interaction", target);
    expect(read.status).toBe("success");
    const version = read.status === "success" ? read.value.version : "1";

    const edited = await records.update("interaction", target, version, { subject: "Synthetic changed subject" });
    expect(edited.status === "failure" ? edited.error.category : "changed").toBe("not_allowed");
    const deleted = await records.archive("interaction", target, version);
    expect(deleted.status === "failure" ? deleted.error.category : "deleted").toBe("not_allowed");
    // F-006's reply rule (AM-04): a refused export is a read, so it gets the missing-record reply, never rows.
    const exported = await records.exportRows("interaction", {});
    expect(exported.status === "failure" ? exported.error.category : "returned").toBe("not_found");
    expect(world.events.filter((event) => event.actingUser === entry.directoryObjectId && event.outcome === "allowed" && event.action !== "read")).toEqual([]);
  });

  it("documents path: open in the elevation's scopes is allowed; store and move are refused not_allowed with 0 CON-05 writes", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    const during = entry.expectedDuring!;
    minute = APPROVED_FROM + 20;
    const check = windowCheck([windowOf(during)]);
    const parentId = idsWhere(during.scopes, ["general"])[0];
    const documents = createDocumentsGateway({
      documents: documentStore.port(), records: createRecordsGateway(world.store.port()),
      sendSecurityEvent: () => undefined, raiseAlert: () => undefined, supportAccess: { check, clock },
    }).forUser({ reference: entry.directoryObjectId, token: `test-only-token-${entry.directoryObjectId}`, groups: DUAL_GROUPS, confirmedGroups: DUAL_GROUPS }, randomUUID());

    const inScope = documentStore.documents.find((document) => during.scopes.some((scope) => document.ref.itemId === `item-${scope}-general`))!;
    expect((await documents.readDocumentDetails(inScope.ref)).status).toBe("success");

    const callsBefore = documentStore.calls.length;
    const stored = await documents.storeDocument({
      parent: { table: "interaction", recordId: parentId }, fileName: "note.txt", title: "Synthetic note",
      documentType: "note", documentDate: "2026-12-04", content: Buffer.from("synthetic"),
    });
    const moved = await documents.moveDocument({
      hubDocumentId: randomUUID(), from: inScope.ref, parent: { table: "interaction", recordId: parentId },
    });
    expect(stored.status === "failure" ? stored.error.category : "stored").toBe("not_allowed");
    expect(moved.status === "failure" ? moved.error.category : "moved").toBe("not_allowed");
    expect(documentStore.calls.length - callsBefore).toBe(0);
  });
});

describe("TS-F009-ELV-03 refused at once at the approved end and at an early end (FR-028)", () => {
  it("after the approved end every read is 403 not_allowed and no record.read is written", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    minute = APPROVED_END;
    const reach = await reachOf(entry.directoryObjectId, windowCheck([windowOf(entry.expectedDuring!)]));
    expect(reach.listRefused).toBe("not_allowed");
    expect(new Set(reach.refusedReads)).toEqual(new Set(["not_allowed"]));
    expect(recordReads(entry.directoryObjectId)).toEqual([]);
  });

  it("at minute 69 the record opens; at minute 70 (approved end) and after an early end it is refused", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    const during = entry.expectedDuring!;
    const target = idsWhere(during.scopes, ["restricted"])[0];

    minute = APPROVED_END - 1;
    expect((await reachOf(entry.directoryObjectId, windowCheck([windowOf(during)]))).opened).toContain(target);
    minute = APPROVED_END;
    expect((await reachOf(entry.directoryObjectId, windowCheck([windowOf(during)]))).opened).toEqual([]);

    // An early end at minute 30: refused from then on, though the approved end is later.
    minute = 30;
    expect((await reachOf(entry.directoryObjectId, windowCheck([windowOf(during, APPROVED_FROM, 30)]))).opened).toEqual([]);
  });

  it("the check is asked with the hub clock's time on every request", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    const check = windowCheck([windowOf(entry.expectedDuring!)]);
    minute = 42;
    await reachOf(entry.directoryObjectId, check);
    expect(check.asked.length).toBeGreaterThan(0);
    expect(new Set(check.asked.map((at) => at.getTime()))).toEqual(new Set([T0 + 42 * MINUTE]));
  });
});

describe("TS-F009-ELV-04 removal fails: the hub refuses from the approved end", () => {
  it("support-group membership stays in the token, and still nothing is reached after the approved end", async () => {
    const entry = answerKeyEntry("ELV-SIM-003");
    expect(entry.change).toBe("elevation_removal_fails");
    minute = APPROVED_END + 5;
    const reach = await reachOf(entry.directoryObjectId, windowCheck([windowOf(entry.expectedDuring!)]));
    expect(reach.opened).toEqual([]);
    expect(reach.documents).toEqual([]);
    expect(reach.documentCalls).toBe(0);
  });
});

describe("TS-F009-ELV-05 a restricted read under elevation is logged with adminRole=support_admin", () => {
  it("record.read carries adminRole support_admin", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    minute = APPROVED_FROM + 1;
    const reach = await reachOf(entry.directoryObjectId, windowCheck([windowOf(entry.expectedDuring!)]));
    const restricted = idsWhere(entry.expectedDuring!.scopes, ["restricted"]);
    expect(reach.opened).toEqual(expect.arrayContaining(restricted));
    const reads = recordReads(entry.directoryObjectId);
    expect(reads.length).toBeGreaterThan(0);
    expect(reads.every((event) => event.adminRole === "support_admin")).toBe(true);
  });
});

describe("TS-F009-ELV-06 a support-group member with no elevation is refused", () => {
  it("403, no record and no document", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    minute = APPROVED_FROM - 1;
    const reach = await reachOf(entry.directoryObjectId, windowCheck([windowOf(entry.expectedDuring!)]));
    expect(reach.listRefused).toBe("not_allowed");
    expect(reach.opened).toEqual([]);
    expect(reach.documents).toEqual([]);
  });
});

describe("TS-F009-ELV-07 (hub part) a check that throws refuses (fail closed)", () => {
  it("no record and no document when the check cannot answer", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    const check = windowCheck([windowOf(entry.expectedDuring!)]);
    check.failing = true;
    minute = APPROVED_FROM + 20;
    const reach = await reachOf(entry.directoryObjectId, check);
    expect(reach.opened).toEqual([]);
    expect(reach.documents).toEqual([]);
  });
});

describe("TS-F009-ELV-08 a leaver during an elevation loses access at whichever end comes first", () => {
  it("the leaver end first: disabled at minute 30 of an elevation to minute 70, refused 401 at minute 31", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    const administrator = entry.directoryObjectId;
    const check = windowCheck([windowOf(entry.expectedDuring!)]);
    // The pick-up read the account as disabled at minute 30 (the leaver), holding its groups.
    const record: MembershipRecord = {
      readAt: new Date(T0 + 30 * MINUTE),
      entries: new Map([[administrator, { directoryObjectId: administrator, accountEnabled: false, groupIds: new Set(SUPPORT_GROUPS), groupSeenAt: new Map() }]]),
    };
    minute = 31;
    const claims = { oid: administrator, groups: SUPPORT_GROUPS, iat: Math.floor((T0 + 20 * MINUTE) / 1000) };
    // The elevation alone would still open records now; the backend's membership step refuses before any records step.
    expect((await check(administrator, clock.now())).active).toBe(true);
    expect(confirmMembership(claims, record, clock.now(), { membershipMaxAgeMinutes: 60 })).toEqual({ kind: "refused", problem: "not_signed_in", reason: "account_disabled" });
  });

  it("the elevation end first: still a hub member at minute 70, refused by the check from then on", async () => {
    const entry = answerKeyEntry("ELV-SIM-001");
    minute = APPROVED_END;
    expect((await reachOf(entry.directoryObjectId, windowCheck([windowOf(entry.expectedDuring!)]))).opened).toEqual([]);
  });
});

// ELV-03 (events) and ELV-05 (alert) through F-008's own pieces: the request is made and approved in the privileged
// access mock, F-008's reconcile writes the elevation record, and `hasActiveElevation` on that record says whether the
// administrator is elevated now. What an elevation opens comes from the elevation's role in the client's settings;
// the answer key's scopes and levels stand in for that mapping here (F-008's fixture role opens a placeholder scope).
// The hub's events reach the monitoring mock through F-008's outbox and dispatch job.
describe("TS-F009-ELV-03 and ELV-05 with F-008's elevation record and the SIEM mock", () => {
  let elevation: ElevationWorld;
  const entry = answerKeyEntry("ELV-SIM-001");
  const administrator = entry.directoryObjectId;
  const during = entry.expectedDuring!;
  const hubClock = { now: () => elevation.clock.now() };

  /** F-008's real answer for "active now?"; when active, it opens the answer key's scopes and levels. */
  const realCheck: ActiveElevationCheck = async (directoryObjectId, at) => {
    const answer = await hasActiveElevation(elevation.deps.store, directoryObjectId, at);
    return answer.active
      ? { active: true, scopes: during.scopes, levels: during.clearance as Sensitivity[] }
      : { active: false, scopes: [], levels: [] };
  };

  beforeEach(async () => {
    elevation = await createElevationWorld();
    await elevation.pamCall("PUT", "/pam/groups", { ...GROUPS, supportMembers: [administrator] });
  });
  afterEach(async () => {
    await elevation.stop();
  });

  /** Request at minute 0, approval at minute 10 (60 minutes asked, so the approved end is minute 70). */
  async function approvedElevation(): Promise<string> {
    const outcome = await elevation.submit(validBody, administrator);
    if (outcome.kind !== "accepted") throw new Error(`The request was not accepted: ${outcome.kind}`);
    elevation.goToMinute(10);
    expect((await elevation.approve(outcome.requestId, APPROVER)).status).toBe(200);
    await elevation.reconcile();
    return outcome.requestId;
  }

  /** One direct read of a record by the administrator now, through the records path with the support step. */
  async function readAsAdministrator(recordId: string) {
    world.supportAccess = { check: realCheck, clock: hubClock };
    const records = world.recordsFor({
      objectId: administrator, tokenGroups: SUPPORT_GROUPS, requestId: randomUUID(),
      signedInUser: { reference: administrator, token: `test-only-token-${administrator}` },
    });
    return records.read("interaction", recordId);
  }

  const categoryOf = (reply: Awaited<ReturnType<typeof readAsAdministrator>>) => (reply.status === "failure" ? reply.error.category : "returned");

  it("ELV-03: open at minute 69, refused at once at the approved end (70); the SIEM mock holds the start and the end", async () => {
    const requestId = await approvedElevation();
    const target = idsWhere(during.scopes, ["general"])[0];

    elevation.goToMinute(69);
    expect(categoryOf(await readAsAdministrator(target))).toBe("returned");
    elevation.goToMinute(70);
    expect(categoryOf(await readAsAdministrator(target))).toBe("not_allowed");

    await elevation.reconcile();
    await elevation.dispatch();
    const seen = (await elevation.siemStatus()).elevations.find((item) => item.elevationRequestId === requestId);
    expect(seen).toMatchObject({ startedAt: "2026-12-01T09:10:00.000Z", endedAt: "2026-12-01T10:10:00.000Z" });
  });

  it("ELV-03: an early end at minute 30 refuses at once; the SIEM mock holds the start and the early end", async () => {
    const requestId = await approvedElevation();
    const target = idsWhere(during.scopes, ["general"])[0];

    elevation.goToMinute(30);
    expect(categoryOf(await readAsAdministrator(target))).toBe("returned");
    expect(await endElevationEarly(elevation.deps, elevation.pam, requestId, administrator)).toEqual({ kind: "ended" });
    expect(categoryOf(await readAsAdministrator(target))).toBe("not_allowed");

    await elevation.dispatch();
    const seen = (await elevation.siemStatus()).elevations.find((item) => item.elevationRequestId === requestId);
    expect(seen).toMatchObject({ startedAt: "2026-12-01T09:10:00.000Z", endedAt: "2026-12-01T09:30:00.000Z" });
  });

  it("ELV-05: one restricted read under elevation gives record.read with adminRole=support_admin and exactly 1 alert", async () => {
    await approvedElevation();
    elevation.goToMinute(20);
    const restricted = idsWhere(during.scopes, ["restricted"])[0];
    expect(categoryOf(await readAsAdministrator(restricted))).toBe("returned");

    const reads = recordReads(administrator);
    expect(reads).toHaveLength(1);
    expect(reads[0].adminRole).toBe("support_admin");
    // The hub's own path to F-008's outbox, then F-008's dispatch job to the monitoring mock.
    const sender = createOutboxSecurityEventSender(elevation.deps.outbox, elevation.clock);
    for (const facts of reads) await sendAccessEvents({ sender, clock: elevation.clock, writeDiagnostic: () => undefined }, facts);
    await elevation.dispatch();

    const received = await elevation.received();
    expect(received.filter((event) => event.type === "record.read" && event.user === administrator)).toEqual([
      expect.objectContaining({ sensitivity: "restricted", detail: expect.stringContaining("adminRole=support_admin") }),
    ]);
    const alerts = (await elevation.alerts()).filter((alert) => alert.rule === "admin_restricted_read");
    expect(alerts).toHaveLength(1);
  });
});
