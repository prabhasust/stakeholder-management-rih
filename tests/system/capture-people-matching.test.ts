// Opening a capture item proposes only people the user may open, worked out at that moment (TS-07; FR-004, FR-011,
// FR-044, BRU-13, FS-ACC-09, SYN-MSY-08). Hidden and unknown addresses answer in one shape, and a shared address is never matched.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { matchOf, proposePeople } from "../../services/bff/src/capture/people-matching";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";
import { caseOf, eventsOf } from "../support/capture-pack-seeds";

type Person = { displayName: string; address: string; part: string; match: string; personId?: string; organisationName?: string | null };

let system: StartedSystem;
// A colleague has a person record only once F-014's internal-people sync has run.
beforeAll(async () => {
  system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true });
  await system.runInternalPeopleSync();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Saves the case's source as its first user and opens it. */
async function reviewOf(caseId: string, sourceType = "email") {
  const { userId, reference } = firstOf(caseId);
  const user = await captureUserOn(system, userId);
  const review = await user.saveAndOpen(reference, sourceType);
  expect(review.status, review.text).toBe(200);
  return { user, review, people: review.body.people as Person[] };
}

const organisationName = (id: string) => String(system.records.readRow("accounts", id)?.name);
const known = (people: Person[]) => people.filter((person) => person.match === "known_stakeholder");

/** The known stakeholders of the review, as the answer key names them. */
function expectKnown(caseId: string, people: Person[]) {
  const expected = caseOf(caseId).users[0].matchedPeople!;
  expect(known(people).map((person) => [person.personId, person.organisationName]))
    .toEqual(expected.map((person) => [person.personId, organisationName(person.organisationId)]));
}

describe("TS-07 who the review proposes", () => {
  it("fr_004 CAP-C01 a known stakeholder is matched, with the organisation, and the user is a colleague", async () => {
    const { review, people } = await reviewOf("CAP-C01");
    expectKnown("CAP-C01", people);
    expect(people.map((person) => [person.part, person.match])).toEqual([["recipient", "internal_colleague"], ["sender", "known_stakeholder"]]);
    expect(review.body).toMatchObject({ sourceType: "email", interactionType: "email", status: "new", canConfirm: true, scopeChoices: ["network"] });
  });

  it("fr_004 a hidden person (CAP-C03) answers in the same shape as an unknown address (CAP-C02)", async () => {
    const hidden = (await reviewOf("CAP-C03")).people.find((person) => person.address === "amelia.colbert@gov-sim.example")!;
    const unknown = (await reviewOf("CAP-C02")).people.find((person) => person.address === "gov-006@gov-sim.example")!;
    expect(hidden.match).toBe("not_known");
    expect(unknown.match).toBe("not_known");
    expect(Object.keys(hidden).sort()).toEqual(["address", "displayName", "match", "part"]);
    expect(Object.keys(unknown).sort()).toEqual(Object.keys(hidden).sort());
  });

  it("fr_044 CAP-C07 a unit's shared address is matched to nobody", async () => {
    const { people } = await reviewOf("CAP-C07");
    const sender = people.find((person) => person.address === "pricing.unit@gov-sim.example")!;
    expect(sender.personId).toBeUndefined();
    // No record holds this address, so it cannot be told from an unknown one (implementation-notes, T027).
    expect(sender.match).toBe("not_known");
  });

  it("fr_044 CAP-C21 a meeting whose only external person is hidden proposes no stakeholder", async () => {
    const { people } = await reviewOf("CAP-C21", "calendar-event");
    expect(known(people)).toEqual([]);
    expect(people.filter((person) => person.personId !== undefined).every((person) => person.match === "internal_colleague")).toBe(true);
  });

  it("fr_004 a person the user has since lost is not proposed at the next open", async () => {
    const { user, review, people } = await reviewOf("CAP-C04");
    const [stakeholder] = known(people);
    system.records.removeRow("contacts", stakeholder.personId!);
    const again = (await user.open(review.body.id)).body.people as Person[];
    system.records.reset();
    await system.runInternalPeopleSync();
    expect(known(again)).toEqual([]);
    expect(again.find((person) => person.address === stakeholder.address)).toMatchObject({ match: "not_known" });
  });

  it("fr_004 another user's item and a made-up one are the same 404", async () => {
    const { userId } = firstOf("CAP-C36");
    const itemId = String(storedItemsOf(system, userId)[0].srih_captureitemid);
    const other = await captureUserOn(system, firstOf("CAP-C01").userId);
    const theirs = await other.open(itemId);
    const missing = await other.open("5eed0018-0000-4000-8000-00000000dead");
    expect([theirs.status, missing.status]).toEqual([404, 404]);
    expect({ ...theirs.body, requestId: "" }).toEqual({ ...missing.body, requestId: "" });
  });

  it("fr_045 opening a restricted item writes one entry, and returns nothing when it cannot", async () => {
    const { userId } = firstOf("CAP-C31");
    const user = await captureUserOn(system, userId);
    const itemId = String(storedItemsOf(system, userId)[0].srih_captureitemid);
    const opened = await user.open(itemId);
    expect(opened.status, opened.text).toBe(200);
    expect(system.records.accessLogRows().filter((row) => row.srih_requestid === opened.requestId)).toHaveLength(1);
    system.records.setAccessLogWritable(false);
    const refused = await user.open(itemId);
    system.records.setAccessLogWritable(true);
    expect(refused.status).toBe(503);
    expect(refused.body).toMatchObject({ type: "urn:srih:problem:log_unavailable" });
  });
});

describe("TS-07 a meeting under review (Story 2 scenario 10)", () => {
  it("fr_011 CAP-C14 gives the title, type, times and people, and no body text", async () => {
    const seeded = eventsOf("CAP-C14")[0].event;
    const { review, people } = await reviewOf("CAP-C14", "calendar-event");
    expect(review.body).toMatchObject({ sourceType: "calendar-event", interactionType: "meeting", title: seeded.subject });
    expect(Date.parse(review.body.endsAt) - Date.parse(review.body.occurredAt)).toBe(60 * 60 * 1000);
    expectKnown("CAP-C14", people);
    expect(people.find((person) => person.part === "organiser")).toMatchObject({ match: "internal_colleague" });
    expect(people.find((person) => person.address === "gov-006@gov-sim.example")).toMatchObject({ match: "not_known" });
    expect(review.text).not.toContain("Please bring the revised feeder constraint map");
  });
});

describe("FR-004 the organisation is named as on the date of the source", () => {
  // No organisation of a capture case was renamed, so a stand-in reader gives one that was.
  const rows: Record<string, unknown[]> = {
    person: [{ id: "person-1", version: "1", fullName: "Synthetic Person", personType: "external", workEmail: "a@gov-sim.example", organisation: "org-1" }],
    organisation: [{ id: "org-1", version: "1", name: "New Office", earlierName: "Old Office", nameChangedOn: "2026-06-01" }],
  };
  const reader = { listIn: async (table: string) => ({ ok: true, value: rows[table] }) } as unknown as RegisterReader;
  const writer = { name: "A", workEmail: "A@gov-sim.example", part: "sender" as const, declined: false };

  it.each([["2026-05-31T00:00:00Z", "Old Office"], ["2026-06-02T00:00:00Z", "New Office"]])("fr_004 on %s it is %s", async (date, name) => {
    const proposed = await proposePeople(reader, [writer], Date.parse(date));
    expect(proposed).toMatchObject({ ok: true, value: [{ match: "known_stakeholder", organisationName: name }] });
  });
});

describe("FR-044 an address that more than one person holds", () => {
  const source = { name: "Synthetic Unit", workEmail: "unit@gov-sim.example", part: "sender" as const, declined: false };
  const holder = (id: string) => ({ id, fullName: id, personType: "external" });

  it("fr_044 is a shared address and is matched to nobody", () => {
    expect(matchOf(source, [holder("one"), holder("two")])).toEqual({ match: "shared_address" });
  });

  it("fr_008 a person who declined is matched to nobody", () => {
    expect(matchOf({ ...source, declined: true }, [holder("one")])).toEqual({ match: "not_known" });
  });
});

// A local start has no staff list, so the register holds no record of the user until the internal-people sync has run.
describe("FR-004 the user's own address when the register holds no record of them", () => {
  it("fr_004 is a colleague, never an unknown stakeholder to be added", async () => {
    system.records.reset();
    const { userId, reference } = firstOf("CAP-C02");
    const review = await (await captureUserOn(system, userId)).saveAndOpen(reference);
    const people = review.body.people as Array<{ part: string; match: string; personId?: string }>;
    const own = people.find((person) => person.part === "recipient")!;
    expect(own.match, review.text).toBe("internal_colleague");
    expect(own.personId).toBeUndefined();
    expect(people.find((person) => person.part === "sender")!.match).toBe("not_known");
  });
});
