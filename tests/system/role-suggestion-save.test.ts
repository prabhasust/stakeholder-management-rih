// T032 (TS-10; FR-011, FR-014, FS-AIC-02, FS-AIC-03, FS-AIG-03, FS-AIG-04, BRU-02, NFR-AI-06, NFR-AI-11, NFR-AI-12, SC-004): saving a
// draft with role suggestions, through `updateInteraction` on the started system.
// Key-driven: every save attempt of the answer key that has rows (RL-CAPTURE-ACTIONS, RL-CAPTURE-TWO-ROLES, RL-CAPTURE-NOT-ALLOWED,
// RL-CAPTURE-LINKED-HIDDEN) is sent as the owner, and what is stored afterwards is compared with the key: the links and their role
// source, the outcome of each suggestion (accepted, edited, rejected, or still pending), and for a refused save the key's sentence and
// nothing saved. The test applies no rule of its own to decide what should happen.
// Explicit refusals (one 400 body, nothing saved): an id that is not a shown pending suggestion of this draft, one id on two rows, an id
// both kept and rejected, a row for another person than the suggestion's, either input on create or on a confirmed interaction, and a
// body that names a role source.
// NOT HERE: the 25 pending rows (cap, change-set size), a store that fails part-way and the lost reply: those need rows made at test time
// and a faulting store, and are written with T038's faults (the notes say so).
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { WebApiClient } from "../../connectors/record-store/web-api-client";
import { callBackend } from "../helpers/record-doors";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionWrites, newInteractionBody, storedInteraction, storedLinksOf, versionSeenBy } from "../support/interaction-writes";
import { hubIdOfItem, hubIdOfRole } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { changeAiSettings, interactionIdOfCase } from "../support/role-lens-drafts";
import { sweepProfilePath } from "../support/register-doors";
import type { Attempt, KeyEntry } from "../../data/synthetic/role-lens-answer-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CASES = ["RL-CAPTURE-ACTIONS", "RL-CAPTURE-TWO-ROLES", "RL-CAPTURE-NOT-ALLOWED", "RL-CAPTURE-LINKED-HIDDEN"];

/** The stored suggestion (past every rule), by its pack item id. */
const storedSuggestion = (itemId: string) => {
  const row = system.records.readRow("srih_aisuggestions", hubIdOfItem(itemId));
  return row === undefined ? undefined : fromRow("ai-suggestion", row) as Record<string, unknown>;
};
const activeLinksOf = (interactionId: string) => storedLinksOf(system, interactionId).filter((link) => link.state !== "archived");

/** The body the form would send for an attempt's rows: the draft's own links with a role, then each kept row, and the removed ones. */
function bodyOf(interactionId: string, attempt: Attempt) {
  const existing = activeLinksOf(interactionId).filter((link) => typeof link.role === "string").map((link) => ({ person: String(link.person), role: String(link.role) }));
  const people = [...existing];
  const rejectedSuggestions: string[] = [];
  for (const row of attempt.rows ?? []) {
    const shownRow = attempt.suggestions!.find((one) => one.suggestion === row.suggestion)!;
    if (row.act === "remove") rejectedSuggestions.push(hubIdOfItem(row.suggestion!));
    else if (row.act === "pick-role") people.push({ person: hubIdOfItem(row.person), role: hubIdOfRole(row.role!), suggestion: hubIdOfItem(row.suggestion!) } as never);
    else if (row.act === "keep-suggested") people.push({ person: hubIdOfItem(row.person), role: hubIdOfRole(shownRow.prefilledRole!), suggestion: hubIdOfItem(row.suggestion!) } as never);
  }
  return { people, ...(rejectedSuggestions.length === 0 ? {} : { rejectedSuggestions }) };
}

const saveAttempts = (): Array<{ entry: KeyEntry; attempt: Attempt }> => roleLensKey().entries
  .filter((entry) => CASES.includes(entry.caseKey))
  .flatMap((entry) => (entry.attempts ?? []).filter((attempt) => attempt.action === "save" && attempt.rows !== undefined && attempt.aiSettings === undefined).map((attempt) => ({ entry, attempt })));

describe("TS-10 explicit refusals change nothing and say one thing", () => {
  const draft = () => interactionIdOfCase("RL-CAPTURE-ACTIONS");
  const owner = () => userOfProfile("network-cleared-2");
  const send = async (body: unknown, id = draft()) =>
    interactionWrites.update(system, await system.tokenFor(owner()), id, body, { version: await versionSeenBy(system, owner(), id) });
  const shownIds = () => ["PACK-AIS-10001", "PACK-AIS-10002"].map(hubIdOfItem);

  it("fr_014 a suggestion id that is not a shown pending suggestion of this draft is 400 on people, naming nothing", async () => {
    const reply = await send({ people: [{ person: hubIdOfItem("PACK-PER-001"), role: hubIdOfRole("Owner"), suggestion: "5eed0000-0000-4000-8000-00000000dead" }] });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body.field).toBe("people");
    // The one body of every 400: the field and F-016's generic detail, no id, name or suggestion.
    expect(reply.body.detail).toBe("Please try again.");
    expect(reply.text).not.toContain("PACK-");
  });

  it("fr_014 a role source in the body is refused and nothing is saved", async () => {
    const before = activeLinksOf(draft()).length;
    const reply = await send({ people: [{ person: hubIdOfItem("PACK-PER-001"), role: hubIdOfRole("Owner"), roleSource: "ai-confirmed" }] });
    expect(reply.status).toBe(400);
    expect(activeLinksOf(draft())).toHaveLength(before);
  });

  it("fr_014 the same suggestion on two rows, or both kept and rejected, is 400", async () => {
    const [first] = shownIds();
    const person = hubIdOfItem("PACK-PER-001");
    const twice = await send({ people: [{ person, role: hubIdOfRole("Owner"), suggestion: first }, { person, role: hubIdOfRole("Regulator"), suggestion: first }] });
    expect(twice.status).toBe(400);
    const both = await send({ people: [{ person, role: hubIdOfRole("Owner"), suggestion: first }], rejectedSuggestions: [first] });
    expect(both.status).toBe(400);
    expect(both.body.field).toBe("people");
  });

  it("fr_014 a suggestion on create, or on a confirmed interaction, is 400 and nothing is made", async () => {
    const token = await system.tokenFor(owner());
    const created = await interactionWrites.create(system, token, { type: "meeting", occurredAt: "2026-11-01T01:00:00Z", subject: "x", people: [{ person: hubIdOfItem("PACK-PER-001"), role: hubIdOfRole("Owner"), suggestion: shownIds()[0] }], scope: "network", sensitivity: "general" });
    expect(created.status).toBe(400);
    // RL-CAPTURE-OUTCOME-HIDDEN is the pack's confirmed interaction; its owner is network-cleared.
    const confirmedId = interactionIdOfCase("RL-CAPTURE-OUTCOME-HIDDEN");
    const ownerOfConfirmed = userOfProfile("network-cleared");
    const reply = await interactionWrites.update(system, await system.tokenFor(ownerOfConfirmed), confirmedId, { rejectedSuggestions: [shownIds()[0]] },
      { version: await versionSeenBy(system, ownerOfConfirmed, confirmedId) });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.body.field).toBe("people");
  });
});

describe("TS-10 each save attempt of the key stores what the key says", () => {
  it("fr_014 links, role source and each suggestion's outcome, or the key's sentence with nothing saved", async () => {
    const attempts = saveAttempts();
    expect(attempts.length, "save attempts of the key").toBeGreaterThan(3);
    await changeAiSettings(system, { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" });
    for (const { entry, attempt } of attempts) {
      const label = `${entry.caseKey} ${attempt.name}`;
      const interactionId = interactionIdOfCase(entry.caseKey);
      const owner = userOfProfile(entry.user);
      const linksBefore = activeLinksOf(interactionId).length;
      const pendingBefore = (attempt.suggestions ?? []).map((one) => storedSuggestion(one.suggestion)?.action ?? null);
      const reply = await interactionWrites.update(system, await system.tokenFor(owner), interactionId, bodyOf(interactionId, attempt), { version: await versionSeenBy(system, owner, interactionId) });

      if (attempt.result === "refused") {
        expect(reply.status, `${label}: ${reply.text}`).toBe(400);
        expect(reply.body.detail, label).toBe(attempt.message);
        expect(activeLinksOf(interactionId), `${label} saved nothing`).toHaveLength(linksBefore);
        expect((attempt.suggestions ?? []).map((one) => storedSuggestion(one.suggestion)?.action ?? null), `${label} outcomes`).toEqual(pendingBefore);
        continue;
      }
      expect(reply.status, `${label}: ${reply.text}`).toBe(200);
      for (const expected of attempt.linksAfter ?? []) {
        const link = activeLinksOf(interactionId).find((one) => one.person === hubIdOfItem(expected.person) && one.role === hubIdOfRole(expected.role));
        expect(link, `${label} link ${expected.person} ${expected.role}`).toBeDefined();
        expect(link!.roleSource, `${label} role source of ${expected.person}`).toBe(expected.roleSource);
      }
      for (const one of attempt.suggestions ?? []) {
        const stored = storedSuggestion(one.suggestion)!;
        expect(stored.action ?? null, `${label} outcome of ${one.suggestion}`).toBe(one.outcome);
        if (one.outcome !== null) {
          expect(stored.user, `${label} user of ${one.suggestion}`).toBe(owner);
          expect(typeof stored.time, `${label} time of ${one.suggestion}`).toBe("string");
        }
      }
    }
  }, 300_000);
});

// ----- rows made at test time: the cap, a store that fails, a reply that is lost -----
// A draft with no links gets pending suggestions for new external people (and new topics), added to the records run as pack rows
// (`addSeedRows`); `reset()` takes them away after each case. The drafts are made by the door, as a person would.

const NEW_ROWS = 25;
const NETWORK = 100000000;
const GENERAL = 100000000;
const hex = (n: number): string => n.toString(16).padStart(10, "0");
const personId = (n: number): string => `5eed0002-0000-4000-8000-0f${hex(n)}`;
const suggestionId = (n: number): string => `5eed0023-0000-4000-8000-0f${hex(n)}`;
const topicId = (n: number): string => `5eed0011-0000-4000-8000-0f${hex(n)}`;

async function draftWithSuggestions(rows: number, topics = 0) {
  const owner = userOfProfile("network-cleared-2");
  const token = await system.tokenFor(owner);
  const created = await interactionWrites.create(system, token, newInteractionBody(owner, { people: [] }));
  expect(created.status, created.text).toBe(201);
  const id = String(created.body.id);
  // The draft is Network and General (the owner's creation scope), so its people and suggestions are too.
  expect([storedInteraction(system, id)!.scope, storedInteraction(system, id)!.sensitivity]).toEqual(["network", "general"]);
  const people = Array.from({ length: rows }, (_, n) => ({
    "@srih.entitySet": "contacts", contactid: personId(n + 1), firstname: "Synth", lastname: `Cap${n + 1}`, fullname: `Synth Cap${n + 1}`,
    srih_persontype: "external", srih_personstatus: "active", srih_scope: NETWORK, srih_sensitivity: GENERAL, srih_verified: true, statecode: 0,
  }));
  const suggestions = Array.from({ length: rows }, (_, n) => ({
    "@srih.entitySet": "srih_aisuggestions", srih_aisuggestionid: suggestionId(n + 1), _srih_suggestedperson_value: personId(n + 1), srih_field: "roles", srih_action: null,
    srih_suggestedvalue: hubIdOfRole("Regulator"), srih_targetrecord: `interaction:${id}`, srih_scope: NETWORK, srih_sensitivity: GENERAL, statecode: 0,
  }));
  const topicRows = Array.from({ length: topics }, (_, n) => ({ "@srih.entitySet": "srih_topics", srih_topicid: topicId(n + 1), srih_name: `Cap topic ${n + 1}`, srih_active: true, srih_scope: 100000003, srih_sensitivity: 100000000, statecode: 0 }));
  system.records.addSeedRows([...people, ...suggestions, ...topicRows] as never);
  return { owner, token, id };
}

const shownOf = async (owner: string, id: string) => {
  const reply = await callBackend(system, await system.tokenFor(owner), "GET", `/api/v1/interactions/${id}/role-suggestions`, {});
  expect(reply.status, reply.text).toBe(200);
  return reply.body as unknown as { suggestions: Array<{ suggestionId: string; person: { id: string } }>; more: boolean };
};
const keptRows = (shown: Array<{ suggestionId: string; person: { id: string } }>) =>
  shown.map((one) => ({ person: one.person.id, role: hubIdOfRole("Regulator"), suggestion: one.suggestionId }));
const ALL_ON = { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" } as const;

describe("TS-10 the cap, a failing store and a lost reply", () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    system.records.setFault("none");
    system.records.reset();
    await changeAiSettings(system, ALL_ON);
  });

  it("fr_014 25 pending rows show 19; a full save of the 19 with a new date and 20 topics succeeds; then the other 6 show", async () => {
    await changeAiSettings(system, ALL_ON);
    const { owner, token, id } = await draftWithSuggestions(NEW_ROWS, 20);
    const first = await shownOf(owner, id);
    expect(first.suggestions).toHaveLength(19);
    expect(first.more).toBe(true);
    // An interaction holds at most 10 topics, so 20 topic writes are 10 taken off and 10 put on: the draft first holds topics 1 to 10.
    const held = await interactionWrites.update(system, token, id, { topics: Array.from({ length: 10 }, (_, n) => topicId(n + 1)) }, { version: await versionSeenBy(system, owner, id) });
    expect(held.status, held.text).toBe(200);
    // The interaction, 19 links, 19 outcomes and 20 topic writes are 59 writes, within the 60 of one change set.
    const saved = await interactionWrites.update(system, token, id, {
      occurredAt: new Date(Date.now() - 2 * 86_400_000).toISOString(), people: keptRows(first.suggestions),
      topics: Array.from({ length: 10 }, (_, n) => topicId(n + 11)),
    }, { version: await versionSeenBy(system, owner, id) });
    expect(saved.status, saved.text).toBe(200);
    expect(activeLinksOf(id)).toHaveLength(19);
    const second = await shownOf(owner, id);
    expect(second.suggestions).toHaveLength(NEW_ROWS - 19);
    expect(second.more).toBe(false);
    // The 6 that are left are undecided, so a confirm waits for them (C1).
    const confirmed = await interactionWrites.confirm(system, token, id, { version: await versionSeenBy(system, owner, id) });
    expect(confirmed.status, confirmed.text).toBe(400);
    expect(storedInteraction(system, id)!.status).toBe("draft");
  }, 180_000);

  it("fr_014 the store failing as the change set is sent leaves no link, and every suggestion stays pending", async () => {
    await changeAiSettings(system, ALL_ON);
    const { owner, token, id } = await draftWithSuggestions(3);
    const shown = await shownOf(owner, id);
    const version = await versionSeenBy(system, owner, id);
    const send = WebApiClient.prototype.send;
    vi.spyOn(WebApiClient.prototype, "send").mockImplementation(async function (this: WebApiClient, request) {
      if (request.path.endsWith("/$batch")) throw new Error("The store failed.");
      return send.call(this, request);
    });
    const reply = await interactionWrites.update(system, token, id, { people: keptRows(shown.suggestions) }, { version });
    expect(reply.status, reply.text).toBeGreaterThanOrEqual(500);
    vi.restoreAllMocks();
    expect(activeLinksOf(id)).toHaveLength(0);
    for (const one of shown.suggestions) expect(system.records.readRow("srih_aisuggestions", one.suggestionId)?.srih_action ?? null).toBeNull();
    // The same save, tried again, is made once.
    const again = await interactionWrites.update(system, token, id, { people: keptRows(shown.suggestions) }, { version: await versionSeenBy(system, owner, id) });
    expect(again.status, again.text).toBe(200);
    expect(activeLinksOf(id)).toHaveLength(3);
  }, 120_000);

  it("fr_014 the store applying the change set and the reply being lost: the same key again gives outcome_unknown, and one set of links stands", async () => {
    await changeAiSettings(system, ALL_ON);
    const { owner, token, id } = await draftWithSuggestions(3);
    const shown = await shownOf(owner, id);
    const version = await versionSeenBy(system, owner, id);
    const key = randomUUID();
    const send = WebApiClient.prototype.send;
    const spy = vi.spyOn(WebApiClient.prototype, "send").mockImplementation(async function (this: WebApiClient, request) {
      const reply = await send.call(this, request);
      if (!request.path.endsWith("/$batch")) return reply;
      spy.mockRestore();
      throw new Error("The reply was lost.");
    });
    const first = await interactionWrites.update(system, token, id, { people: keptRows(shown.suggestions) }, { key, version });
    expect(first.status, first.text).toBeGreaterThanOrEqual(500);
    vi.restoreAllMocks();
    const again = await interactionWrites.update(system, token, id, { people: keptRows(shown.suggestions) }, { key, version });
    expect([again.status, again.body.type], again.text).toEqual([503, "urn:srih:problem:outcome_unknown"]);
    expect(activeLinksOf(id)).toHaveLength(3);
    for (const one of shown.suggestions) expect(system.records.readRow("srih_aisuggestions", one.suggestionId)?.srih_action).toBe("accepted");
  }, 120_000);
});
