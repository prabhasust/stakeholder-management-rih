// T021 (TS-37 create and change part; FR-017, FR-019, SC-005, NFR-DAT-01): after a create and a change made through the
// hub's doors, the change history itself (CON-08 `readChangeHistory` as the audit call context) holds who, when, and
// the earlier and new value of every field that changed, for the interaction and for its links.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AuditedChangeHistoryEntry } from "../../connectors/record-store/mapping";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  activeRole, creators, externalPersonOf, internalPersonOf, interactionWrites, newInteractionBody, storedLinksOf,
} from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { auditedHistoryOf } from "../support/register-owners";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every entry says who made the change and when. */
function expectWhoAndWhen(history: readonly AuditedChangeHistoryEntry[], user: string): void {
  expect(history.length).toBeGreaterThan(0);
  for (const entry of history) {
    expect(entry.by).toBe(user);
    expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
  }
}

/** The earlier and new value of each field the history's changes name. */
const valuesByField = (history: readonly AuditedChangeHistoryEntry[]) =>
  Object.fromEntries(history.flatMap((entry) => entry.changes).map((change) => [change.field, [change.earlier, change.new]]));

describe("TS-37 an interaction's create and changes are in the change history", () => {
  it("fr_017 a create is in the history of the interaction and of each of its links, with who and when", async () => {
    const user = creators()[0];
    const created = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user));
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);

    const history = await auditedHistoryOf(system, "interaction", id);
    expect(history.map((entry) => entry.action)).toEqual(["create"]);
    expectWhoAndWhen(history, user);

    const links = storedLinksOf(system, id);
    expect(links.length).toBe(2);
    for (const link of links) {
      const linkHistory = await auditedHistoryOf(system, "link", String(link.id));
      expect(linkHistory.map((entry) => entry.action)).toEqual(["create"]);
      expectWhoAndWhen(linkHistory, user);
    }
  }, 60_000);

  it("fr_019 a change keeps the earlier and new value of every field it changed, on the interaction and its links", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const body = newInteractionBody(user, {
      fields: { summary: "First summary.", notes: "First notes.", decisions: "First decisions.", outcomes: "First outcomes.", stakeholderViews: "First views." },
    });
    const created = await interactionWrites.create(system, token, body);
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);
    const linksBefore = storedLinksOf(system, id);
    const external = externalPersonOf(user).id;
    const externalLink = linksBefore.find((link) => link.person === external)!;
    const internalLink = linksBefore.find((link) => link.person !== external)!;

    const occurredAt = new Date(Date.parse(String(body.occurredAt)) - 3 * 86_400_000).toISOString();
    const secondRole = activeRole("stakeholder", [activeRole("stakeholder").id]).id;
    const changed = await interactionWrites.update(system, token, id, {
      subject: "Changed subject", type: "call", occurredAt,
      fields: { summary: "Second summary.", notes: "Second notes.", decisions: "Second decisions.", outcomes: "Second outcomes.", stakeholderViews: "Second views." },
      people: [{ person: external, role: secondRole }, { person: internalPersonOf(user).id, role: activeRole("client").id }],
    }, { version: String(created.body.version) });
    expect(changed.status, changed.text).toBe(200);

    const history = await auditedHistoryOf(system, "interaction", id);
    expect(history.map((entry) => entry.action)).toEqual(["create", "change"]);
    expectWhoAndWhen(history, user);
    const values = valuesByField(history);
    expect(values).toMatchObject({
      subject: [body.subject, "Changed subject"],
      interactionType: ["meeting", "call"],
      summary: ["First summary.", "Second summary."],
      notes: ["First notes.", "Second notes."],
      decisions: ["First decisions.", "Second decisions."],
      outcomes: ["First outcomes.", "Second outcomes."],
      stakeholderViews: ["First views.", "Second views."],
    });
    expect(values.occurredAt.map((value) => Date.parse(String(value)))).toEqual([Date.parse(String(body.occurredAt)), Date.parse(occurredAt)]);

    // The replaced role: its link is archived. The kept link moves to the new date. Both are in the history.
    const dropped = await auditedHistoryOf(system, "link", String(externalLink.id));
    expect(dropped.map((entry) => entry.action)).toEqual(["create", "archive"]);
    expect(valuesByField(dropped).state).toEqual(["active", "archived"]);
    const kept = await auditedHistoryOf(system, "link", String(internalLink.id));
    expectWhoAndWhen(kept, user);
    expect(valuesByField(kept).linkDate).toEqual([String(internalLink.linkDate), occurredAt.slice(0, 10)]);
  }, 60_000);

  it("fr_019 a change of source keeps the earlier and new source, when one is replaced and when it is taken away", async () => {
    // A creator who may open at least two documents, so one source can replace another.
    let user = "";
    let links: string[] = [];
    for (const candidate of creators()) {
      const listed = await callBackend(system, await system.tokenFor(candidate), "GET", "/api/v1/interactions/source-documents");
      const found = ((listed.body.documents ?? []) as Array<{ sourceLink: string }>).map((document) => document.sourceLink);
      if (found.length >= 2) { user = candidate; links = found.slice(0, 2); break; }
    }
    expect(links, "a creator who may open two documents").toHaveLength(2);
    const token = await system.tokenFor(user);
    const [first, second] = links;
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { source: { sourceType: "document", reference: first } }));
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);

    const replaced = await interactionWrites.update(system, token, id, { source: { sourceType: "document", reference: second } }, { version: String(created.body.version) });
    expect(replaced.status, replaced.text).toBe(200);
    const afterReplace = await auditedHistoryOf(system, "interaction", id);
    expectWhoAndWhen(afterReplace, user);
    expect(valuesByField(afterReplace).sourceLink).toEqual([first, second]);

    const removed = await interactionWrites.update(system, token, id, { source: null }, { version: String(replaced.body.version) });
    expect(removed.status, removed.text).toBe(200);
    const afterRemove = valuesByField((await auditedHistoryOf(system, "interaction", id)).slice(-1));
    // The store takes no null for either field: a cleared source is an empty link and the pack's no-source type (T029).
    expect(afterRemove.sourceLink).toEqual([second, ""]);
    expect(afterRemove.sourceType).toEqual(["document", "synthetic"]);
  }, 90_000);

  it("fr_019 a confirmation keeps the status before and after", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    const id = String(created.body.id);
    expect((await interactionWrites.confirm(system, token, id, { version: String(created.body.version) })).status).toBe(200);
    const history = await auditedHistoryOf(system, "interaction", id);
    expectWhoAndWhen(history, user);
    expect(valuesByField(history).status).toEqual(["draft", "confirmed"]);
  }, 60_000);
});
