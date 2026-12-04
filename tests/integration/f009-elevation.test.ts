// T052 (FR-019 item 10, FR-026, FR-028, FR-029, FS-ACC-10, NFR-SEC-A05, NFR-RF-03, F-008 FR-030): a UST support
// administrator reaches business records and documents only while an approved elevation is active, and only what it
// opens; access ends at the approved or early end, whatever the directory still says.
//
// Source of each case: the pack's elevation items in the answer key (`ELV-SIM-001` approved, `-002` overlap, `-003`
// removal fails, `-004` never approved; FR-019 item 10). The generated scenario files that carry these item ids are
// blocked (T048, implementation-notes "Waiting for a person"), so the cases read the answer key directly.
//
// What runs: F-006's AccessControlledRecords over the in-memory store (tests/support/access-world.ts) and F-007's
// documents gateway over the counting document store (tests/support/f009-documents-world.ts), each given the support
// access step (T055). F-008's active-elevation check is played by a window check built from the answer key: F-008's
// own tests prove `hasActiveElevation`; here the point is what the hub does with its answer. Synthetic data only.
import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Sensitivity } from "../../packages/access-model";
import { createDocumentsGateway } from "../../services/bff/src/documents/documents-gateway";
import { confirmMembership } from "../../services/bff/src/directory-access/confirm-membership";
import type { MembershipRecord } from "../../services/bff/src/directory-access/membership-record";
import type { ActiveElevationCheck } from "../../services/bff/src/directory-access/support-access";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { AccessWorld } from "../support/access-world";
import { answerKeyEntry, SEARCH_WORD, type ExpectedAccess } from "../support/f009-change-world";
import { StaleTokenDocumentStore } from "../support/f009-documents-world";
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
        interactionType: "meeting", occurredAt: "2026-11-02T00:00:00.000Z", status: "draft",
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
    const entry = answerKeyEntry("ELV-SIM-004");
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
