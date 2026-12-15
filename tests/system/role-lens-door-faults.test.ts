// T038 (TS-17, door part; FR-013, FR-016, FR-017, NFR-INT-11, SIM-MCK-05, SC-009): the new and the changed doors of F-015 under the
// records mock's fault modes, through the started system. (The store part of TS-17 is in role-lens-faults.test.ts.)
// Each case runs on a system of its own, so an open circuit breaker never stands in for the fault.
//   - A read gives the plain problem (throttled 429, down, slow and bad data 503 `unavailable`) and no list, count or partial answer.
//   - A write changes nothing under a fault. A slow store may or may not have taken a write, so a write may say "outcome unknown";
//     it never says the change was made.
//   - With repeated rows (duplicate) a read gives what it gives with no fault, and a write is made once.
// Doors: getRoleLensChoices, listLinkedRecords, listRoleSuggestions, and the changed getTimeline, listRemovedInteractions, listRecords,
// searchRecords, updateInteraction (with a suggestion decided) and confirmInteraction.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors } from "../support/interaction-doors";
import { interactionWrites, storedInteraction, storedLinksOf, versionSeenBy } from "../support/interaction-writes";
import { hubIdOfItem, hubIdOfRole } from "../support/role-lens-ids";
import { getChoices, listLinkedRecords, userOfProfile } from "../support/role-lens-doors";
import { changeAiSettings, interactionIdOfCase } from "../support/role-lens-drafts";
import { sweepProfilePath } from "../support/register-doors";

let shared: StartedSystem;
beforeAll(async () => { shared = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await shared?.stop(); }, 60_000);

const ALL_ON = { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" } as const;
const OWNER_OF_DRAFTS = "network-cleared-2";

/** A door ready to be called; a write door also says what it stores and what the store holds once it is made. */
interface Prepared { call(): Promise<DoorReply>; stored?(): unknown; made?: unknown }
interface Door { name: string; kind: "read" | "write"; prepare(on: StartedSystem): Promise<Prepared> }

const subjectEntry = () => roleLensKey().entries.find((entry) => entry.caseKey === "RL-TWO-ROLES-MEETING")!;
const subject = () => hubIdOfItem(subjectEntry().surfaces![0].subject!);
const reader = () => userOfProfile(subjectEntry().user);
const owner = () => OWNER_OF_DRAFTS;
const lens = () => `externalRole=${hubIdOfRole("Owner")}`;

const readDoor = (name: string, call: (on: StartedSystem, token: string) => Promise<DoorReply>): Door => ({
  name, kind: "read",
  async prepare(on) {
    const token = await on.tokenFor(reader());
    return { call: () => call(on, token) };
  },
});

/** What a draft's suggestion and links are, as stored. */
const draftState = (on: StartedSystem, id: string, suggestionHubId: string) => () => ({
  action: on.records.readRow("srih_aisuggestions", suggestionHubId)?.srih_action ?? null,
  links: storedLinksOf(on, id).filter((link) => link.state !== "archived").length,
  status: storedInteraction(on, id)?.status,
});

const DOORS: Door[] = [
  readDoor("getRoleLensChoices", async (on) => getChoices(on, reader())),
  readDoor("listLinkedRecords", async (on) => listLinkedRecords(on, reader(), "people", subject(), { externalRole: hubIdOfRole("Owner") })),
  {
    name: "listRoleSuggestions", kind: "read",
    async prepare(on) {
      await changeAiSettings(on, ALL_ON);
      const token = await on.tokenFor(userOfProfile(owner()));
      const id = interactionIdOfCase("RL-CAPTURE-ACTIONS");
      return { call: () => callBackend(on, token, "GET", `/api/v1/interactions/${id}/role-suggestions`, {}) };
    },
  },
  readDoor("getTimeline (lens)", async (on, token) => interactionDoors.getTimeline(on, token, {
    recordType: "person", recordId: subject(), pageSize: 100, lens: { externalRole: hubIdOfRole("Owner") },
  })),
  {
    // The restore list is the S&E Lead's.
    name: "listRemovedInteractions (lens)", kind: "read",
    async prepare(on) {
      const token = await on.tokenFor(userOfProfile("se-lead"));
      return { call: () => interactionWrites.listRemoved(on, token, `removal=soft-deleted&pageSize=50&${lens()}`) };
    },
  },
  readDoor("listRecords (lens)", async (on, token) => callBackend(on, token, "GET", `/api/v1/records/issue?fields=title&pageSize=50&${lens()}`, {})),
  readDoor("searchRecords (lens)", async (on, token) => callBackend(on, token, "POST", "/api/v1/records/issue/search", { body: { keyword: "a", fields: ["title"], pageSize: 50, lens: { externalRole: hubIdOfRole("Owner") } } })),
  {
    name: "updateInteraction (a suggestion removed)", kind: "write",
    async prepare(on) {
      await changeAiSettings(on, ALL_ON);
      const id = interactionIdOfCase("RL-CAPTURE-ACTIONS");
      const [token, version] = [await on.tokenFor(userOfProfile(owner())), await versionSeenBy(on, userOfProfile(owner()), id)];
      // A save leaves no shown suggestion undecided (W-19), so every one shown is removed.
      const shown = await callBackend(on, token, "GET", `/api/v1/interactions/${id}/role-suggestions`, {});
      const rejected = (shown.body.suggestions as Array<{ suggestionId: string }>).map((one) => one.suggestionId);
      expect(rejected.length).toBeGreaterThan(0);
      return {
        call: () => interactionWrites.update(on, token, id, { rejectedSuggestions: rejected }, { version }),
        stored: draftState(on, id, rejected[0]), made: { action: "rejected" },
      };
    },
  },
  {
    name: "confirmInteraction (a draft with every role set)", kind: "write",
    async prepare(on) {
      const id = interactionIdOfCase("RL-DRAFT-ALL-ROLES-SET");
      const draftOwner = userOfProfile("network-cleared");
      const [token, version] = [await on.tokenFor(draftOwner), await versionSeenBy(on, draftOwner, id)];
      return { call: () => interactionWrites.confirm(on, token, id, { version }), stored: draftState(on, id, hubIdOfItem("PACK-AIS-10002")), made: { status: "confirmed" } };
    },
  },
];

const FAILING = [["throttled", 429, "throttled"], ["down", 503, "unavailable"], ["slow", 503, "unavailable"], ["bad_data", 503, "unavailable"]] as const;
type Fault = (typeof FAILING)[number][0];

/** One call under a fault, on a system of its own. */
async function underFault(door: Door, fault: Fault) {
  const own = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  try {
    const prepared = await door.prepare(own);
    const before = prepared.stored?.();
    own.records.setFault(fault);
    const reply = await prepared.call();
    own.records.setFault("none");
    return { reply, before, after: prepared.stored?.() };
  } finally {
    await own.stop();
  }
}

/** The reply is a problem and nothing else: no page, list, id or count a screen could take for an answer. */
const expectOnlyAProblem = (reply: DoorReply) =>
  expect(Object.keys(reply.body).filter((key) => !["type", "title", "status", "detail", "requestId"].includes(key))).toEqual([]);

describe.each(DOORS.filter((door) => door.kind === "read"))("TS-17 $name under the store's fault modes", (door) => {
  it.each(FAILING)("sim_mck_05 in %s mode answers %i %s and no partial answer", async (fault, status, type) => {
    const { reply } = await underFault(door, fault);
    expect(reply.status, reply.text).toBe(status);
    expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
    expectOnlyAProblem(reply);
  }, 180_000);

  it("sim_mck_05 in duplicate mode answers what it answers with no fault", async () => {
    const prepared = await door.prepare(shared);
    const normal = await prepared.call();
    expect(normal.status, normal.text).toBe(200);
    shared.records.setFault("duplicate");
    try {
      const repeated = await prepared.call();
      expect(repeated.status, repeated.text).toBe(200);
      expect(repeated.body).toEqual(normal.body);
    } finally {
      shared.records.setFault("none");
    }
  }, 60_000);
});

describe.each(DOORS.filter((door) => door.kind === "write"))("TS-17 $name under the store's fault modes", (door) => {
  it.each(FAILING.filter(([fault]) => fault !== "slow"))("sim_mck_05 in %s mode answers %i %s and nothing is changed", async (fault, status, type) => {
    const { reply, before, after } = await underFault(door, fault);
    expect(reply.status, reply.text).toBe(status);
    expect(reply.body.type).toBe(`urn:srih:problem:${type}`);
    expectOnlyAProblem(reply);
    expect(after).toEqual(before);
  }, 180_000);

  it("sim_mck_05 in slow mode answers 503, never as made", async () => {
    const { reply, before, after } = await underFault(door, "slow");
    expect(reply.status, reply.text).toBe(503);
    expect(["urn:srih:problem:outcome_unknown", "urn:srih:problem:unavailable"]).toContain(String(reply.body.type));
    expectOnlyAProblem(reply);
    expect(after).toEqual(before);
  }, 180_000);

  it("sim_mck_05 in duplicate mode the change is made once", async () => {
    const prepared = await door.prepare(shared);
    const before = prepared.stored!();
    // The first call of a user settles their access settings with no fault, so the repeated rows meet the write itself.
    for (const profile of [OWNER_OF_DRAFTS, "network-cleared"]) await callBackend(shared, await shared.tokenFor(userOfProfile(profile)), "GET", "/api/v1/interactions/types", {});
    shared.records.setFault("duplicate");
    try {
      const reply = await prepared.call();
      expect(reply.status, reply.text).toBe(200);
    } finally {
      shared.records.setFault("none");
    }
    const after = prepared.stored!();
    expect(after).not.toEqual(before);
    expect(after).toMatchObject(prepared.made as object);
  }, 120_000);
});

// ----- T040: what the backend log and the access log say about each new door (TS-17, TS-10; FR-010, FR-014, FR-017, NFR-DAT-01) -----
// DEVIATION from the task text: this is here and not in role-lens-faults.test.ts, which runs on the connector harness; it needs the
// whole started system. ASSUMPTION: "each suggestion outcome is in the access log" is met by the one `edit` entry of the interaction's
// change set (who, when, request) together with the entry's own `user` and `time` on each outcome row: no entry is made for each outcome.
describe("T040 the logs of the role lens doors", () => {
  let own: StartedSystem;
  beforeAll(async () => {
    own = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
    await changeAiSettings(own, ALL_ON);
  }, 120_000);
  afterAll(async () => { await own?.stop(); }, 60_000);

  /** One call, the lines the backend and the connector wrote while it ran, and the access log entries it made. */
  async function observed(user: string, call: (token: string, requestId: string) => Promise<DoorReply>) {
    const requestId = crypto.randomUUID();
    const token = await own.tokenFor(user);
    const before = own.records.accessLogRows().length;
    const written: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation(((chunk: unknown) => { written.push(String(chunk)); return true; }) as never);
    let reply: DoorReply;
    try { reply = await call(token, requestId); } finally { spy.mockRestore(); }
    const lines = written.flatMap((chunk) => chunk.split("\n")).filter((line) => line.startsWith("{")).map((line) => JSON.parse(line) as Record<string, unknown>);
    return { reply, requestId, lines, text: written.join(""), entries: own.records.accessLogRows().slice(before).filter((row) => row.srih_requestid === requestId) };
  }

  const allNames = (): string[] => [...new Set(own.records.readRows("contacts").map((row) => String(row.fullname ?? "")).filter((name) => name.length > 4))];

  it("sim_mck_10 each new door writes lines of one request identifier, and none holds a person's name or a suggestion's person", async () => {
    const reader = userOfProfile(subjectEntry().user);
    const owner = userOfProfile(OWNER_OF_DRAFTS);
    const draft = interactionIdOfCase("RL-CAPTURE-ACTIONS");
    const doors: Array<[string, string, (token: string, requestId: string) => Promise<DoorReply>]> = [
      ["getRoleLensChoices", reader, (token, requestId) => callBackend(own, token, "GET", "/api/v1/role-lens/choices", { requestId })],
      ["listLinkedRecords", reader, (token, requestId) => callBackend(own, token, "GET", `/api/v1/register/people/${subject()}/linked-records?${lens()}`, { requestId })],
      ["listRoleSuggestions", owner, (token, requestId) => callBackend(own, token, "GET", `/api/v1/interactions/${draft}/role-suggestions`, { requestId })],
    ];
    const names = allNames();
    expect(names.length, "person names to look for").toBeGreaterThan(5);
    for (const [name, user, call] of doors) {
      const { reply, requestId, lines, text } = await observed(user, call);
      expect(reply.status, `${name}: ${reply.text}`).toBe(200);
      expect(lines.length, `${name} lines`).toBeGreaterThan(1);
      for (const line of lines) expect([line.requestId, line.requestIdentifier].filter((value) => value !== undefined), `${name}: ${JSON.stringify(line)}`).toEqual([requestId]);
      for (const person of names) expect(text, `${name} must not log ${person}`).not.toContain(person);
    }
  }, 120_000);

  it("fr_014 nfr_dat_01 the suggestions read, and a save that decides them, are in the access log with the acting user and the request id", async () => {
    const owner = userOfProfile(OWNER_OF_DRAFTS);
    const id = interactionIdOfCase("RL-CAPTURE-ACTIONS");
    const read = await observed(owner, (token, requestId) => callBackend(own, token, "GET", `/api/v1/interactions/${id}/role-suggestions`, { requestId }));
    const shown = (read.reply.body.suggestions as Array<{ suggestionId: string }>).map((one) => one.suggestionId);
    expect(shown.length).toBeGreaterThan(0);
    const readEntry = read.entries.find((row) => row.srih_recordtable === "srih_aisuggestion");
    expect(readEntry, "the read of the suggestions").toBeDefined();
    expect(readEntry!.srih_actinguser).toBe(owner);

    const version = await versionSeenBy(own, owner, id);
    const saved = await observed(owner, (token, requestId) => interactionWrites.update(own, token, id, { rejectedSuggestions: shown }, { version, requestId }));
    expect(saved.reply.status, saved.reply.text).toBe(200);
    const edits = saved.entries.filter((row) => row.srih_action === "edit" && row.srih_recordtable === "srih_interaction");
    expect(edits, "one edit entry for the change set").toHaveLength(1);
    expect(edits[0].srih_actinguser).toBe(owner);
    // Each outcome row says who and when, set by the backend.
    for (const suggestion of shown) {
      const row = own.records.readRow("srih_aisuggestions", suggestion)!;
      expect([row.srih_action, row._srih_user_value ?? row.srih_user], suggestion).toEqual(["rejected", owner]);
      expect(typeof (row.srih_time ?? row.srih_decidedon), `${suggestion} time`).toBe("string");
    }
  }, 120_000);

  it("fr_010 a confirm asks the hidden-links question once and it is in the access log", async () => {
    const owner = userOfProfile("network-cleared");
    const id = interactionIdOfCase("RL-CAPTURE-LINKED-HIDDEN");
    const version = await versionSeenBy(own, owner, id);
    const confirmed = await observed(owner, (token, requestId) => interactionWrites.confirm(own, token, id, { version, requestId }));
    expect(confirmed.reply.status, confirmed.reply.text).toBe(200);
    expect(confirmed.lines.filter((line) => line.operation === "hasHiddenLinks"), "the question, as the connector logged it").toHaveLength(1);
    expect(confirmed.entries.some((row) => row.srih_recordtable === "srih_link" && row.srih_action === "read"), "the question in the access log").toBe(true);
    expect(confirmed.entries.filter((row) => row.srih_action === "edit" && row.srih_recordtable === "srih_interaction")).toHaveLength(1);
    // T-13: the question runs as the signed-in user, never as a service identity (no connector line of the request names one).
    for (const row of confirmed.entries) expect(row.srih_actinguser, `${row.srih_action} ${row.srih_recordtable}`).toBe(owner);
    expect(confirmed.lines.filter((line) => (line.identity as { kind?: string } | undefined)?.kind === "service"), "service identities").toEqual([]);
  }, 120_000);
});
