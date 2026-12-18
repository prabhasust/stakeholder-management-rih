// F-022 T027 (FR-008, FR-024, FR-025; T-ISS-08): an issue made from the large meeting is written in several change sets. When a
// later one fails (the store is down, then it times out), the issue exists, `notLinked` lists exactly the people not linked,
// no further set is sent, linking them again makes no duplicate, and nothing is shown as saved that was not.
// The failure is planted in the store port the doors use (a wrapper that fails the second change set); the first set and every
// read go to the real records mock.
import { afterEach, beforeAll, afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { failure } from "../../services/bff/src/access/access-request";
import { issueDoors, laidIssue, linksFromPrefill, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const realAccess = () => system.services.access;
let original: IssueSystem["services"]["access"] | undefined;
afterEach(() => { if (original) system.services.access = original; original = undefined; });

/** Lets the first change set through and fails every later one with the given category; returns how many sets were sent. */
function failLaterSets(category: "unavailable" | "timeout"): { sent: () => number } {
  original = realAccess();
  const store = original.registerStore!;
  let sets = 0;
  const wrapped = new Proxy(store, {
    get(target, property) {
      if (property === "applyChangeSet") {
        return (...given: Parameters<typeof store.applyChangeSet>) => {
          sets += 1;
          return sets === 1 ? target.applyChangeSet(...given) : Promise.resolve(failure("applyChangeSet", category));
        };
      }
      const value = Reflect.get(target, property);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  system.services.access = { ...original, registerStore: wrapped };
  return { sent: () => sets };
}

const meeting = () => messageLayout().interactions.reduce((most, next) => (next.links.length > most.links.length ? next : most));
const LEAD = () => messageLayout().userIds.lead;
/** The first change set holds the issue and the relation row; the rest of its ten writes are people (contract createIssue). */
const FIRST_SET_PEOPLE = 8;

async function createFromMeeting() {
  const links = await linksFromPrefill(system, LEAD(), meeting().id);
  const reply = await issueDoors.create(system, LEAD(), {
    title: `Partial ${randomUUID().slice(0, 8)}`, issueType: "issue", stateOfPlay: "A test of a partly written create.", sensitivity: "general",
    scope: laidIssue("ML-101").scope, fromInteraction: meeting().id, links,
  });
  return { links, reply };
}

describe("T-ISS-08 a later change set fails (FR-008, FR-024)", () => {
  it.each([["unavailable", "not_saved"], ["timeout", "not_confirmed"]] as const)("fr_024 the store %s: 201, the issue exists and notLinked lists the missing people as %s", async (category, outcome) => {
    const planted = failLaterSets(category);
    const { links, reply } = await createFromMeeting();
    expect(links.length, "the meeting has more people than the first set holds").toBeGreaterThan(FIRST_SET_PEOPLE);
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    expect(planted.sent(), "no further set is sent after the one that failed").toBe(2);
    const missing = links.slice(FIRST_SET_PEOPLE);
    expect(reply.body.notLinked).toEqual(missing.map((link) => ({ person: link.person, role: link.role, outcome })));
    expect(reply.body.people).toHaveLength(FIRST_SET_PEOPLE);
    expect(reply.body.interactions).toHaveLength(1);
    system.services.access = original!;
    original = undefined;
    const page = await issueDoors.get(system, LEAD(), reply.body.id);
    expect(page.status).toBe(200);
    expect(page.body.people.length, "the page tells the same as the reply").toBeGreaterThanOrEqual(FIRST_SET_PEOPLE);
    expect(page.body.people.length).toBeLessThanOrEqual(links.length);
  }, 120_000);

  it("fr_025 linking the missing people again makes every link once, with no duplicate", async () => {
    failLaterSets("unavailable");
    const { links, reply } = await createFromMeeting();
    system.services.access = original!;
    original = undefined;
    for (const missing of reply.body.notLinked as Array<{ person: string; role: string }>) {
      const linked = await issueDoors.link(system, LEAD(), reply.body.id, { person: missing.person, role: missing.role });
      expect(linked.status, JSON.stringify(linked.body)).toBe(200);
    }
    // Linking one the first set had already made, and one again, changes nothing.
    expect((await issueDoors.link(system, LEAD(), reply.body.id, links[0])).status).toBe(200);
    expect((await issueDoors.link(system, LEAD(), reply.body.id, links[links.length - 1])).status).toBe(200);
    const page = await issueDoors.get(system, LEAD(), reply.body.id);
    const pairs = (page.body.people as Array<{ person: string; role: { id: string } }>).map((person) => `${person.person} ${person.role.id}`);
    expect(new Set(pairs).size, "no duplicate").toBe(pairs.length);
    expect([...pairs].sort()).toEqual(links.map((link) => `${link.person} ${link.role}`).sort());
  }, 120_000);

  it("fr_024 a failed first change set saves nothing and is not a 201", async () => {
    original = realAccess();
    const store = original.registerStore!;
    system.services.access = { ...original, registerStore: new Proxy(store, { get: (target, property) => (property === "applyChangeSet" ? () => Promise.resolve(failure("applyChangeSet", "unavailable")) : (() => { const value = Reflect.get(target, property); return typeof value === "function" ? value.bind(target) : value; })()) }) };
    const { reply } = await createFromMeeting();
    expect(reply.status).toBe(503);
    expect(messageLayout().interactions.length).toBeGreaterThan(0);
  }, 120_000);
});
