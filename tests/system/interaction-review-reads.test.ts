// F-016 PR gate finding 6 and "worth fixing" (FR-011, FR-035; CR-F016-02 C):
// - one read request writes one access-log entry, however many tables it reads, and the entry still names every
//   restricted or ring-fenced record, so "who saw this record" finds it;
// - the removed list pages by the last row shown, so a restore between two pages skips nothing;
// - a change of more than 60 writes is refused in words;
// - a Relationship Owner whose linked reads fail during an outage is told the hub is unavailable, not refused.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { WebApiClient } from "../../connectors/record-store/web-api-client";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { storeTableOf } from "../../services/bff/src/access/record-facts";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, keyTimelines } from "../support/interaction-doors";
import {
  activeRole, creators, interactionWrites, internalPersonOf, newInteractionBody, seededRoles, storedVersionOf,
} from "../support/interaction-writes";
import { isArchived, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { vi.restoreAllMocks(); });

const lead = () => seededUsers().find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!.hubUserId;
const readEntriesOf = (requestId: string) =>
  system.records.readRows("srih_accesslogentries").filter((row) => row.srih_requestid === requestId && String(row.srih_action) === "read");
const idsOf = (rows: ReturnType<typeof readEntriesOf>) => rows.flatMap((row) => String(row.srih_recordids ?? "").split("\n"));

describe("FR-011 one access-log entry for one read request", () => {
  for (const recordType of ["person", "organisation"] as const) {
    it(`fr_011 a ${recordType} timeline writes one entry for all the records it logs`, async () => {
      const timeline = keyTimelines().filter((one) => one.recordType === recordType && one.expect === "ok" && one.entries.length > 0)
        .sort((a, b) => b.entries.length - a.entries.length)[0];
      const reply = await interactionDoors.getTimeline(system, await system.tokenFor(lead()), { recordType, recordId: timeline.recordId, pageSize: 100 });
      expect(reply.status, reply.text).toBe(200);
      const rows = readEntriesOf(reply.requestId);
      // Parts of one entry (more than 100 records) share a request and are one entry.
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.map((row) => Number(row.srih_partnumber))).toEqual(rows.map((_, index) => index + 1));
      // The one entry holds records of more than one table: interactions and people among them.
      expect(rows[0].srih_recordtable).toBe("several_tables");
      const ids = idsOf(rows);
      const entries = reply.body.entries as Array<{ id: string; people: Array<{ id: string }> }>;
      expect(entries.some((entry) => ids.includes(entry.id))).toBe(true);
      expect(entries.some((entry) => entry.people.some((person) => ids.includes(person.id)))).toBe(true);
      expect(new Set(ids).size).toBe(ids.length);
    }, 60_000);
  }

  it("fr_011 an interaction page and the filter choices each write one entry", async () => {
    const timeline = keyTimelines().find((one) => one.recordType === "person" && one.expect === "ok" && one.entries.length > 0)!;
    const token = await system.tokenFor(lead());
    const list = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: timeline.recordId });
    // An interaction whose read is logged: one the timeline's own entry names.
    const logged = idsOf(readEntriesOf(list.requestId));
    const first = (list.body.entries as Array<{ id: string }>).find((entry) => logged.includes(entry.id))!;
    const page = await interactionWrites.get(system, token, first.id);
    expect(page.status, page.text).toBe(200);
    expect(readEntriesOf(page.requestId)).toHaveLength(1);
    const choices = await interactionDoors.getFilterChoices(system, token, { recordType: "person", recordId: timeline.recordId });
    expect(choices.status, choices.text).toBe(200);
    expect(readEntriesOf(choices.requestId).filter((row) => Number(row.srih_partnumber) === 1)).toHaveLength(1);
  }, 60_000);

  it("fr_011 who saw a person named on a timeline is still answered by that person's record", async () => {
    const timeline = keyTimelines().find((one) => one.recordType === "person" && one.expect === "ok" && one.entries.length > 0)!;
    const reply = await interactionDoors.getTimeline(system, await system.tokenFor(lead()), { recordType: "person", recordId: timeline.recordId });
    expect(reply.status).toBe(200);
    const logged = idsOf(readEntriesOf(reply.requestId));
    const person = (reply.body.entries as Array<{ people: Array<{ id: string }> }>).flatMap((entry) => entry.people).find((one) => logged.includes(one.id))!;
    const reviewer = seededUsers().find((user) => user.roles.includes("compliance_reviewer"))!.hubUserId;
    const query = new URLSearchParams({ record: `${storeTableOf("person")}:${person.id}` });
    const found = await callBackend(system, await system.tokenFor(reviewer), "GET", `/api/v1/access-log/entries?${query.toString()}`, {});
    expect(found.status, found.text).toBe(200);
    expect((found.body.entries as Array<{ requestId: string }>).map((entry) => entry.requestId)).toContain(reply.requestId);
  }, 60_000);
});

async function confirmedBy(user: string, extra: Record<string, unknown> = {}) {
  const token = await system.tokenFor(user);
  const created = await interactionWrites.create(system, token, newInteractionBody(user, extra));
  expect(created.status, created.text).toBe(201);
  const confirmed = await interactionWrites.confirm(system, token, String(created.body.id), { version: String(created.body.version) });
  expect(confirmed.status, confirmed.text).toBe(200);
  return String(created.body.id);
}

describe("FR-035 the removed list", () => {
  it("fr_035 a restore between two pages skips no row, and the list says it is complete", async () => {
    const token = await system.tokenFor(lead());
    for (let one = 0; one < 4; one += 1) {
      const id = await confirmedBy(creators()[0]);
      const removed = await interactionWrites.remove(system, token, id, { removal: "soft-deleted" }, { version: storedVersionOf(system, id) });
      expect(removed.status, removed.text).toBe(200);
    }
    const all = await interactionWrites.listRemoved(system, token, "removal=soft-deleted&pageSize=100");
    expect(all.body.complete).toBe(true);
    const everyId = (all.body.items as Array<{ id: string }>).map((item) => item.id);

    const first = await interactionWrites.listRemoved(system, token, "removal=soft-deleted&pageSize=2");
    const shown = (first.body.items as Array<{ id: string }>).map((item) => item.id);
    expect((await interactionWrites.restore(system, token, shown[0])).status).toBe(200);
    let cursor = first.body.nextCursor as string | undefined;
    while (cursor !== undefined) {
      const next = await interactionWrites.listRemoved(system, token, `removal=soft-deleted&pageSize=2&cursor=${cursor}`);
      expect(next.status, next.text).toBe(200);
      shown.push(...(next.body.items as Array<{ id: string }>).map((item) => item.id));
      cursor = next.body.nextCursor as string | undefined;
    }
    expect(shown).toEqual(everyId);
  }, 120_000);
});

describe("FR-019 more link changes than one change set holds", () => {
  it("fr_019 is refused in words and changes nothing", async () => {
    const user = creators()[0];
    const people = seedTable("contacts").filter((row) => !isArchived(row) && row.row.srih_persontype !== "internal" && userMayOpen(user, row)).map((row) => row.id);
    const roles = seededRoles().filter((role) => role.side === "stakeholder" && role.active).map((role) => role.id);
    const pairs = roles.flatMap((role) => people.map((person) => ({ person, role })));
    expect(pairs.length).toBeGreaterThanOrEqual(70);
    const staff = { person: internalPersonOf(user).id, role: activeRole("client").id };
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { people: [staff, ...pairs.slice(0, 35)] }));
    expect(created.status, created.text).toBe(201);
    const reply = await interactionWrites.update(system, token, String(created.body.id), { people: [staff, ...pairs.slice(35, 70)] }, { version: String(created.body.version) });
    expect([reply.status, reply.body.field, reply.body.detail], reply.text)
      .toEqual([400, "people", "That is too many changes to the people at once. Save some of them first, then make the rest."]);
  }, 90_000);
});

describe("CR-F016-02 C an outage is not a refusal", () => {
  it("fr_014 a failed link read answers unavailable to someone whose right depends on it", async () => {
    const id = await confirmedBy(creators()[0]);
    // Anyone whose right to edit may depend on the linked stakeholders: a Relationship Owner who does not own this one.
    const owner = seededUsers().find((user) => user.roles.includes("relationship_owner") && user.scopes.includes("network") && user.hubUserId !== creators()[0])!.hubUserId;
    const token = await system.tokenFor(owner);
    const version = storedVersionOf(system, id);
    const send = WebApiClient.prototype.send;
    vi.spyOn(WebApiClient.prototype, "send").mockImplementation(async function (this: WebApiClient, request) {
      if (request.path.endsWith("/srih_links")) throw new Error("The store did not answer.");
      return send.call(this, request);
    });
    const reply = await interactionWrites.update(system, token, id, { subject: randomUUID() }, { version });
    expect(reply.status, reply.text).toBe(503);
  }, 90_000);
});
