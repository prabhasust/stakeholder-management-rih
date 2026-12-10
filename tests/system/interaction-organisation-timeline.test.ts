// T019 (TS-06; FR-005, FR-008, FR-010, FR-011, SC-001, FS-INT-04, FS-REG-07, FS-ACC-03, FS-ACC-04): `getTimeline` for an
// organisation on the started system, as each seeded user of the interaction answer key.
// - Each organisation timeline equals the key: the interactions of the people of the organisation and of its visible
//   units, each once, in the key's order, with the people and the organisation names the user may see.
// - A hidden organisation is the same 404 as a random id, and no hidden organisation's id or name is in any body: a unit
//   below a hidden level is shown under the nearest organisation the user may open.
// - Above 300 visible people the reply says it is incomplete (`rollUpComplete: false`).
// - Outside simulated mode the hierarchy queries are unavailable: 503 with the standard body and no partial page.
// - One page costs at most 11 store calls (NFR-PERF-10; 14 until F-021's commitments joined the timeline, ADR-F021-08).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import type { RegisterStorePort } from "../../connectors/record-store/port";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  expectedOrder, interactionContractErrors, interactionDoors, keyNow, keyTimelines, problemWithoutRequestId, timelinePages,
  type CaseTimeline, type KeyPerson,
} from "../support/interaction-doors";
import { keySeedView } from "../support/interaction-pack";
import { hubUser, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { creationScopeOf, mayDo, newPersonBody, oneUserPerRoleSet, organisationUserMayOpen, proposedFacts, registerWrites } from "../support/register-writes";

// Was 14 before F-021's commitments joined the timeline. Measured 11 on 10 Dec 2026 after CR-F021-12 (ADR-F021-08).
const MAX_STORE_CALLS_PER_PAGE = 11;
const ROLL_UP_LIMIT = 300;

const view = keySeedView(Date.parse(keyNow()));
const organisationTimelines = () => keyTimelines().filter((timeline) => timeline.recordType === "organisation");
const found = () => organisationTimelines().filter((timeline) => timeline.expect === "ok");
const hidden = () => organisationTimelines().filter((timeline) => timeline.expect === "not_found");
const label = (timeline: CaseTimeline) => `${timeline.caseId} ${timeline.seededUser} ${timeline.recordId}`;
const keyPeopleOf = (people: KeyPerson[]) => [...people].sort((a, b) => a.person.localeCompare(b.person)).map((person) => ({ ...person, roles: [...person.roles].sort() }));
const WORDS = { draft: "Draft", confirmed: "Confirmed" } as const;

describe("TS-06 the key holds organisation timelines to compare", () => {
  it("fr_008 has organisation timelines the user may open, and units two levels down", () => {
    expect(found().length).toBeGreaterThan(0);
    expect(found().some((timeline) => timeline.entries.length > 0)).toBe(true);
  });
});

describe("TS-06 an organisation's timeline equals the key (FR-008, FR-010)", () => {
  let system: StartedSystem;
  let runDay: Date;
  beforeAll(async () => {
    system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
    runDay = new Date();
  }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  const tokenOf = (timeline: CaseTimeline) => system.tokenFor(timeline.seededUser);

  it("fr_008 each timeline has the key's entries in the key's order, each interaction once, with its people and chips", async () => {
    for (const timeline of found()) {
      const shown = (await timelinePages(system, await tokenOf(timeline), timeline, 100)).flat();
      // The commitments on the timeline are their own kind: the key's rule over the seed names which ones (`commitmentIds`,
      // as in interaction-timeline-every-user.test.ts); the key file orders the interactions.
      const named = view.timelineOfRecord(hubUser(timeline.seededUser), "organisation", view.byId.get(timeline.recordId)!).commitmentIds ?? [];
      expect(shown.filter((entry) => entry.kind === "commitment").map((entry) => entry.id).sort(), `${label(timeline)} commitments`).toEqual(named);
      const entries = shown.filter((entry) => entry.kind !== "commitment");
      const expected = expectedOrder(timeline.entries, runDay, new Date());
      expect(entries.map((entry) => entry.id), label(timeline)).toEqual(expected.map((entry) => entry.id));
      expect(new Set(entries.map((entry) => entry.id)).size, `${label(timeline)} each once`).toBe(entries.length);
      for (const [index, entry] of entries.entries()) {
        expect(entry.group, `${label(timeline)} ${entry.id}`).toBe(expected[index].group);
        expect(entry.status.word, `${label(timeline)} ${entry.id}`).toBe(WORDS[expected[index].status]);
        const shown = [...entry.people]
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((person) => ({ person: person.id, organisationName: person.organisationName, roles: person.roles.map((role) => role.id).sort() }));
        expect(shown, `${label(timeline)} ${entry.id} people`).toEqual(keyPeopleOf(expected[index].people));
      }
    }
  }, 300_000);

  // T050: an organisation with many people has more interactions than one store page, so the store sends a next-page
  // address that holds every person id asked for; the store's contract caps that address at 2,000 characters.
  it("fr_008 every organisation's timeline and filter choices answer, however many people it holds", async () => {
    // A date range and a one-letter keyword that most summaries hold: filters that lengthen the address and still find
    // more than a page.
    const allFilters = { from: "2000-01-01", to: "2100-01-01", q: "e" };
    const organisations = [...new Set(seedTable("accounts").map((row) => row.id))];
    for (const user of [...new Set(found().map((timeline) => timeline.seededUser))]) {
      const token = await system.tokenFor(user);
      for (const recordId of organisations) {
        const subject = { recordType: "organisation", recordId };
        const replies = [
          await interactionDoors.getTimeline(system, token, subject),
          await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 100 }),
          await interactionDoors.getTimeline(system, token, { ...subject, filters: allFilters }),
          await interactionDoors.getFilterChoices(system, token, subject),
        ];
        for (const reply of replies) expect([200, 404], `${user} ${recordId}: ${reply.text}`).toContain(reply.status);
      }
    }
  }, 300_000);

  it("fr_008 an interaction with two people of the organisation is on its timeline once", async () => {
    const timeline = found().find((candidate) => candidate.entries.some((entry) => new Set(entry.people.map((person) => person.person)).size >= 2));
    expect(timeline, "the key holds an interaction with two people of one organisation").toBeDefined();
    const entries = (await timelinePages(system, await tokenOf(timeline!), timeline!, 100)).flat();
    const ids = entries.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
  }, 60_000);

  it("fr_001 every page is valid against the contract's TimelinePage and has no count field", async () => {
    for (const timeline of found().slice(0, 12)) {
      const reply = await interactionDoors.getTimeline(system, await tokenOf(timeline), { recordType: "organisation", recordId: timeline.recordId });
      expect(reply.status, `${label(timeline)} ${reply.text}`).toBe(200);
      expect(interactionContractErrors("TimelinePage", reply.body), label(timeline)).toEqual([]);
      expect(reply.body.rollUpComplete, label(timeline)).toBe(true);
      expect(Object.keys(reply.body).filter((name) => /count|total|hidden/i.test(name)), label(timeline)).toEqual([]);
    }
  }, 120_000);

  it("fs_acc_04 an organisation the user may not open is the same 404 as a random id", async () => {
    for (const timeline of hidden()) {
      const token = await tokenOf(timeline);
      const reply = await interactionDoors.getTimeline(system, token, { recordType: "organisation", recordId: timeline.recordId });
      const random = await interactionDoors.getTimeline(system, token, { recordType: "organisation", recordId: randomUUID() });
      expect(reply.status, label(timeline)).toBe(404);
      expect(problemWithoutRequestId(reply), label(timeline)).toEqual(problemWithoutRequestId(random));
    }
  }, 60_000);

  it("fs_acc_03 no organisation the user may not open has its id or its name in any body", async () => {
    const organisations = seedTable("accounts");
    for (const timeline of found()) {
      const forbidden = organisations.filter((organisation) => !userMayOpen(timeline.seededUser, organisation));
      const reply = await interactionDoors.getTimeline(system, await tokenOf(timeline), { recordType: "organisation", recordId: timeline.recordId, pageSize: 100 });
      const body = JSON.stringify(reply.body);
      for (const organisation of forbidden) {
        expect(body, `${label(timeline)} id of ${String(organisation.row.name)}`).not.toContain(organisation.id);
        expect(body, `${label(timeline)} name ${String(organisation.row.name)}`).not.toContain(JSON.stringify(String(organisation.row.name)));
      }
    }
  }, 120_000);

  it("nfr_perf_10 one page of an organisation's timeline takes at most 11 store calls", async () => {
    const timeline = found().sort((a, b) => b.entries.length - a.entries.length)[0];
    const reply = await interactionDoors.getTimeline(system, await tokenOf(timeline), { recordType: "organisation", recordId: timeline.recordId, pageSize: 25 });
    expect(reply.status, reply.text).toBe(200);
    // The reads are counted. The access log's own writes (F-006 writes one for each part of a reply that holds a
    // restricted or ring-fenced record) are bookkeeping that follows the reads, and they have their own limits.
    const calls = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId && !entry.fieldNames.includes("srih_requestid"));
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.length).toBeLessThanOrEqual(MAX_STORE_CALLS_PER_PAGE);
  }, 60_000);
});

describe("TS-06 above 300 visible people the history says it is incomplete (R-04)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_008 an organisation with 301 people gives rollUpComplete false, and one with fewer gives true", async () => {
    // The pack has no organisation of that size, so a user who may create people fills one through the register's own door.
    const creator = oneUserPerRoleSet().find((user) => {
      const { scope } = creationScopeOf(user);
      return organisationUserMayOpen(user, scope) !== undefined && mayDo(user, "create", proposedFacts("person", scope, "general", user));
    });
    expect(creator, "a seeded user may create a person").toBeDefined();
    const { scope } = creationScopeOf(creator!);
    const organisation = organisationUserMayOpen(creator!, scope)!;
    const token = await system.tokenFor(creator!);
    const before = await interactionDoors.getTimeline(system, token, { recordType: "organisation", recordId: organisation.id });
    expect(before.status, before.text).toBe(200);
    expect(before.body.rollUpComplete).toBe(true);

    const existing = seedTable("contacts").filter((person) => person.row._parentcustomerid_value === organisation.id).length;
    for (let made = 0; made < ROLL_UP_LIMIT + 1 - existing; made += 1) {
      const created = await registerWrites.createPerson(system, token, newPersonBody(organisation.id, scope, "general"), { key: randomUUID() });
      expect(created.status, created.text).toBe(201);
    }
    const after = await interactionDoors.getTimeline(system, token, { recordType: "organisation", recordId: organisation.id });
    expect(after.status, after.text).toBe(200);
    expect(after.body.rollUpComplete).toBe(false);
  }, 600_000);
});

describe("TS-06 outside simulated mode: 503 with the standard body and no partial page (FR-011, A-04)", () => {
  let system: StartedSystem;
  const hierarchyCalls: Array<{ operation: string; outcome: string }> = [];
  beforeAll(async () => {
    // The same way F-014's TS-24 check does it: the register store is made in sandbox mode, so its hierarchy queries are
    // unavailable, and each call is counted.
    const holder: { access?: BackendAccessServices } = {};
    const held = () => (holder.access ?? {}) as unknown as Record<PropertyKey, unknown>;
    const access = new Proxy({} as BackendAccessServices, {
      get: (_target, property) => held()[property],
      has: (_target, property) => property in held(),
      ownKeys: () => Reflect.ownKeys(held()),
      getOwnPropertyDescriptor: (_target, property) => (property in held() ? { configurable: true, enumerable: true, writable: true, value: held()[property] } : undefined),
    });
    system = await startSystem({ write: () => undefined, backendExtras: { access } });
    const simulated = createSimulatedAccessServices("simulated", system.recordsMock)!;
    const sandbox = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, mode: "sandbox", baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
    const counted: RegisterStorePort = {
      applyChangeSet: (context, writes) => sandbox.applyChangeSet(context, writes),
      writeInternalPerson: (context, person) => sandbox.writeInternalPerson(context, person),
      listAbove: async (context, table, id, fields) => {
        const result = await sandbox.listAbove(context, table, id, fields);
        hierarchyCalls.push({ operation: "listAbove", outcome: result.status === "success" ? "success" : result.error.category });
        return result;
      },
      listUnder: async (context, table, id, query) => {
        const result = await sandbox.listUnder(context, table, id, query);
        hierarchyCalls.push({ operation: "listUnder", outcome: result.status === "success" ? "success" : result.error.category });
        return result;
      },
    };
    holder.access = { ...simulated, registerStore: counted };
  }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_011 an organisation's timeline answers 503 unavailable with no entries, and a person's timeline is not affected", async () => {
    // An organisation timeline of a user who also has a person timeline in the key, so both halves are always checked.
    const people = keyTimelines().filter((candidate) => candidate.recordType === "person" && candidate.expect === "ok");
    const timeline = found().find((candidate) => people.some((person) => person.seededUser === candidate.seededUser))!;
    const person = people.find((candidate) => candidate.seededUser === timeline.seededUser)!;
    const token = await system.tokenFor(timeline.seededUser);
    const reply = await interactionDoors.getTimeline(system, token, { recordType: "organisation", recordId: timeline.recordId });
    expect(reply.status, reply.text).toBe(503);
    expect(reply.body.type).toBe("urn:srih:problem:unavailable");
    for (const partial of ["entries", "nextCursor", "rollUpComplete", "pageSize"]) expect(Object.hasOwn(reply.body, partial), partial).toBe(false);
    expect(hierarchyCalls.filter((call) => call.outcome !== "unavailable"), "a hierarchy query reached the store").toEqual([]);

    const personReply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: person.recordId });
    expect(personReply.status, personReply.text).toBe(200);
  }, 60_000);
});
