// T016, T050 (TS-08; FR-010, FR-011, FR-031, NFR-RF-01, FS-ACC-03, FS-ACC-04, SC-001): the interaction ring fence on the
// started system, for each seeded user of the interaction answer key.
// - Canary sweep: the canary is the sensitive interaction in the retail-facing area (case INT-6-2), whose summary holds
//   the planted phrase below. All six read doors are called for every user, and `getTimeline` and
//   `getTimelineFilterChoices` for every person and every organisation of the pack. No user who may not open the canary
//   gets its phrase, subject or id.
// - Not vacuous: a user who may open it gets it from the person timeline, the organisation timeline, the interaction
//   page and (once it is soft deleted) the restore list. The other three doors carry no interaction text or id, so for
//   them there is nothing an allowed user could be shown to find.
// - With the access log down, each read door that returns a logged record (both timelines, the filter choices, the
//   interaction page, the source and the removed list) answers 503 `log_unavailable` and returns nothing of it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, keyPersonTimelines, problemWithoutRequestId } from "../support/interaction-doors";
import { interactionWrites, newInteractionBody, storedVersionOf } from "../support/interaction-writes";
import { seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";

let system: StartedSystem;
// The sweep calls many pages for many users from one address, so the backend's rate limit is raised (sweepProfilePath).
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CANARY_PHRASE = "CANARY-INT-RET-7F3A";
const CANARY_SUBJECT = "Meeting on fleet charging site selection";

const unique = (rows: SeedRow[]) => [...new Map(rows.map((row) => [row.id, row])).values()];
const people = () => unique(seedTable("contacts"));
const organisations = () => unique(seedTable("accounts"));
const interactions = () => unique(seedTable("srih_interactions"));
const users = () => [...new Set(keyPersonTimelines().map((timeline) => timeline.seededUser))];
const records = () => [
  ...people().map((row) => ({ recordType: "person" as const, recordId: row.id })),
  ...organisations().map((row) => ({ recordType: "organisation" as const, recordId: row.id })),
];

/** The seed row of the canary interaction. */
function canaryRow(): SeedRow {
  const row = interactions().find((candidate) => candidate.row.srih_subject === CANARY_SUBJECT);
  if (!row) throw new Error(`No seeded interaction has the subject "${CANARY_SUBJECT}".`);
  return row;
}

/** The person the canary interaction is linked to, with a role of its own (GOV-021 in the plan). */
function canaryPerson(): string {
  const link = seedTable("srih_links").find((candidate) => candidate.row._srih_artefact_value === canaryRow().id && people().some((person) => person.id === candidate.row._srih_person_value));
  if (!link) throw new Error("The canary interaction has no link to a person.");
  return String(link.row._srih_person_value);
}

const carriesCanary = (text: string): boolean => [CANARY_PHRASE, CANARY_SUBJECT, canaryRow().id].some((trace) => text.includes(trace));

/** Every page of one record's timeline, as one text. A refused record is its problem body. */
async function timelineText(token: string, record: { recordType: string; recordId: string }, hubUserIdOfToken: string): Promise<string> {
  const replies: string[] = [];
  let cursor: string | undefined;
  do {
    const reply = await interactionDoors.getTimeline(system, token, { ...record, pageSize: 100, ...(cursor === undefined ? {} : { cursor }) });
    expect([200, 404], `timeline ${hubUserIdOfToken} ${record.recordType} ${record.recordId} page ${replies.length + 1}: ${reply.text}`).toContain(reply.status);
    replies.push(reply.text);
    cursor = reply.body?.nextCursor as string | undefined;
  } while (cursor !== undefined);
  return replies.join("\n");
}

/** What one user gets from each read door, as one text per door (and per record type for the timeline). */
async function everythingSeenBy(hubUserId: string): Promise<Record<string, string>> {
  const token = await system.tokenFor(hubUserId);
  const seen: Record<string, string[]> = {};
  const keep = (door: string, text: string) => (seen[door] ??= []).push(text);
  const get = async (door: string, path: string, allowed: number[]) => {
    const reply = await callBackend(system, token, "GET", path, {});
    // Any other status (400, 429, 503) would make the door's silence mean nothing.
    expect(allowed, `${hubUserId} ${path}: ${reply.text}`).toContain(reply.status);
    keep(door, reply.text);
  };
  for (const record of records()) {
    keep(`getTimeline ${record.recordType}`, await timelineText(token, record, hubUserId));
    const choices = await interactionDoors.getFilterChoices(system, token, record);
    expect([200, 404], `choices ${record.recordType} ${record.recordId}: ${choices.text}`).toContain(choices.status);
    keep("getTimelineFilterChoices", choices.text);
  }
  for (const { id, row } of interactions()) {
    await get("getInteraction", `/api/v1/interactions/${id}`, [200, 404]);
    if (row.srih_sourcelink || id === canaryRow().id) await get("getInteractionSource", `/api/v1/interactions/${id}/source`, [200, 404]);
  }
  await get("listSourceDocuments", "/api/v1/interactions/source-documents", [200, 403]);
  return Object.fromEntries(Object.entries(seen).map(([door, texts]) => [door, texts.join("\n")]));
}

/** Soft deletes the canary as the first user whose right covers it, so the restore list has it to show. Returns that user. */
async function softDeleteCanary(): Promise<string> {
  const { id } = canaryRow();
  for (const user of users().filter((candidate) => userMayOpen(candidate, canaryRow()))) {
    const reply = await interactionWrites.remove(system, await system.tokenFor(user), id, { removal: "soft-deleted" }, { version: storedVersionOf(system, id) });
    if (reply.status === 200) return user;
  }
  throw new Error("No user of the key may soft delete the canary.");
}

/** A seeded user who reads the canary on a person timeline, from the answer key. */
function canaryReader(): string {
  const reader = keyPersonTimelines().find((timeline) => timeline.expect === "ok" && timeline.entries.some((entry) => entry.id === canaryRow().id));
  if (!reader) throw new Error("The key holds no user who reads the canary on a person timeline.");
  return reader.seededUser;
}

/**
 * Asks one read door with the access log working and then with it down. With the log working the reply holds `shown`
 * (so the door really returns the logged record); with it down the reply is 503 `log_unavailable` and holds none of
 * the traces; and the door works again once the log is back.
 */
async function expectRefusedWithoutLog(ask: () => Promise<DoorReply>, shown: string, traces: readonly string[]): Promise<void> {
  const before = await ask();
  expect(before.status, before.text).toBe(200);
  expect(before.text).toContain(shown);
  try {
    system.records.setAccessLogWritable(false);
    const refused = await ask();
    expect(refused.status, refused.text).toBe(503);
    expect(refused.body.type).toBe("urn:srih:problem:log_unavailable");
    for (const trace of [shown, ...traces]) expect(refused.text).not.toContain(trace);
  } finally {
    system.records.setAccessLogWritable(true);
  }
  const back = await ask();
  expect(back.status, back.text).toBe(200);
  expect(back.text).toContain(shown);
}

/** A restricted interaction that names a document, made by a user of the key who may; with who made it. */
async function restrictedInteractionWithSource(): Promise<{ id: string; owner: string }> {
  const owner = seededUsers().find((user) => user.roles.includes("engager") && user.scopes.includes("network") && user.clearance.network === "restricted")!.hubUserId;
  const token = await system.tokenFor(owner);
  const documents = await callBackend(system, token, "GET", "/api/v1/interactions/source-documents", {});
  expect(documents.status, documents.text).toBe(200);
  const created = await interactionWrites.create(system, token, newInteractionBody(owner, {
    sensitivity: "restricted", source: { sourceType: "document", reference: documents.body.documents[0].sourceLink },
  }));
  expect(created.status, created.text).toBe(201);
  return { id: String(created.body.id), owner };
}

describe("TS-08 the interaction ring fence (FR-010, NFR-RF-01)", () => {
  it("fr_031 the canary interaction holds the planted phrase", () => {
    expect(String(canaryRow().row.srih_summary)).toContain(CANARY_PHRASE);
  });

  it("nfr_rf_01 no read door gives the canary to a user who may not open it, and the timelines and page give it to one who may", async () => {
    const leaks: string[] = [];
    const reached = new Set<string>();
    for (const user of users()) {
      const mayOpen = userMayOpen(user, canaryRow());
      for (const [door, text] of Object.entries(await everythingSeenBy(user))) {
        if (!carriesCanary(text)) continue;
        if (mayOpen) reached.add(door);
        else leaks.push(`${user} ${door}`);
      }
    }
    expect(leaks).toEqual([]);
    expect([...reached]).toEqual(expect.arrayContaining(["getTimeline person", "getTimeline organisation", "getInteraction"]));
  }, 900_000);

  it("nfr_rf_01 the restore list gives a soft-deleted canary only to a user who may open it", async () => {
    const leaks: string[] = [];
    let reachedAllowedUser = false;
    try {
      await softDeleteCanary();
      for (const user of users()) {
        const reply = await interactionWrites.listRemoved(system, await system.tokenFor(user), "removal=soft-deleted&pageSize=100");
        // The soft-deleted list is the S&E Lead's: a holder is given it, everyone else is refused.
        const holdsRight = seededUsers().find((candidate) => candidate.hubUserId === user)!.roles.includes("se_lead");
        expect(reply.status, reply.text).toBe(holdsRight ? 200 : 403);
        expect(reply.body.nextCursor, "one page holds the whole list").toBeUndefined();
        const found = carriesCanary(reply.text);
        if (found && !userMayOpen(user, canaryRow())) leaks.push(user);
        if (found && userMayOpen(user, canaryRow())) reachedAllowedUser = true;
      }
    } finally {
      system.records.reset();
    }
    expect(leaks).toEqual([]);
    expect(reachedAllowedUser).toBe(true);
  }, 300_000);

  it("fs_acc_04 a person the user may not open is the same 404 as an unknown one, whatever the timeline holds", async () => {
    // A user who may open every person has nothing to check; at least one user must have.
    let checked = 0;
    for (const user of users()) {
      const token = await system.tokenFor(user);
      const hidden = people().find((row) => !userMayOpen(user, row));
      if (!hidden) continue;
      checked += 1;
      const reply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: hidden.id });
      const unknown = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: "00000000-0000-4000-8000-00000000dead" });
      expect(reply.status, user).toBe(404);
      expect(problemWithoutRequestId(reply), user).toEqual(problemWithoutRequestId(unknown));
    }
    expect(checked).toBeGreaterThan(0);
  }, 120_000);
});

describe("TS-08 with the access log down, every read door refuses (FR-011)", () => {
  const canaryTraces = () => [CANARY_SUBJECT, CANARY_PHRASE, canaryRow().id];

  it("fr_011 the person timeline", async () => {
    const token = await system.tokenFor(canaryReader());
    await expectRefusedWithoutLog(
      () => interactionDoors.getTimeline(system, token, { recordType: "person", recordId: canaryPerson(), pageSize: 100 }), canaryRow().id, canaryTraces());
  }, 120_000);

  it("fr_011 the organisation timeline", async () => {
    const token = await system.tokenFor(canaryReader());
    const organisation = String(people().find((row) => row.id === canaryPerson())!.row._parentcustomerid_value);
    await expectRefusedWithoutLog(
      () => interactionDoors.getTimeline(system, token, { recordType: "organisation", recordId: organisation, pageSize: 100 }), canaryRow().id, canaryTraces());
  }, 120_000);

  it("fr_011 the filter choices", async () => {
    const token = await system.tokenFor(canaryReader());
    // The choices carry no interaction text or id: the canary's person is among the people they offer.
    await expectRefusedWithoutLog(() => interactionDoors.getFilterChoices(system, token, { recordType: "person", recordId: canaryPerson() }), canaryPerson(), canaryTraces());
  }, 120_000);

  it("fr_011 the interaction page", async () => {
    const token = await system.tokenFor(canaryReader());
    await expectRefusedWithoutLog(() => interactionWrites.get(system, token, canaryRow().id), CANARY_SUBJECT, canaryTraces());
  }, 120_000);

  it("fr_011 the source of a restricted interaction", async () => {
    try {
      const { id, owner } = await restrictedInteractionWithSource();
      const token = await system.tokenFor(owner);
      await expectRefusedWithoutLog(() => callBackend(system, token, "GET", `/api/v1/interactions/${id}/source`, {}), "opened", []);
    } finally {
      system.records.reset();
    }
  }, 120_000);

  it("fr_011 the removed list", async () => {
    try {
      const token = await system.tokenFor(await softDeleteCanary());
      await expectRefusedWithoutLog(() => interactionWrites.listRemoved(system, token, "removal=soft-deleted&pageSize=100"), CANARY_SUBJECT, canaryTraces());
    } finally {
      system.records.reset();
    }
  }, 120_000);
});
