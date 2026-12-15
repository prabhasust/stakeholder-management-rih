// F-014 T015 (TS-42 read part; FR-028, SIM-MCK-05, NFR-INT-11): each register read door under the records mock's five
// fault modes gives F-013's read reply for that mode, and never a partial page:
// - throttled → 429 throttled with Retry-After of 1 to 60 seconds;
// - down, and slow (after the connector's attempt limit) → 503 unavailable;
// - bad data → 503 unavailable and no record (ASSUMPTION: the most restrictive reading of "no partial page", for
//   every door, lists included);
// - duplicate → 200, each record once.
// CON-08's circuit breaker opens after five failures, so each throttled, down and slow pair gets a fresh system (as
// F-013's record-door-problems test does). Store faults never touch the identity mock.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { followRef, type Json } from "../helpers/openapi-refs";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyEntries, REGISTER_CONTRACT, registerDoors, seedTable } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type ReadDoor = "listStakeholders" | "searchStakeholders" | "getPersonRecord" | "getOrganisationRecord" | "listOrganisationPeople" | "listReferenceValues";
const READ_DOORS: readonly ReadDoor[] = [
  "listStakeholders", "searchStakeholders", "getPersonRecord", "getOrganisationRecord", "listOrganisationPeople", "listReferenceValues",
];

const isPerson = (id: string) => seedTable("contacts").some((row) => row.id === id);
/** A key user with a person and an organisation they may open (the key's found records). */
function reader() {
  const found = keyEntries().filter((entry) => entry.record?.found === true);
  const person = found.find((entry) => isPerson(entry.record!.id))!;
  const organisation = found.find((entry) => !isPerson(entry.record!.id) && entry.seededUser === person.seededUser)
    ?? found.find((entry) => !isPerson(entry.record!.id))!;
  return { user: person.seededUser, personId: person.record!.id, organisationId: organisation.record!.id, organisationUser: organisation.seededUser };
}

async function callDoor(door: ReadDoor, on: StartedSystem): Promise<DoorReply> {
  const { user, personId, organisationId, organisationUser } = reader();
  const token = await on.tokenFor(door === "getOrganisationRecord" || door === "listOrganisationPeople" ? organisationUser : user);
  switch (door) {
    case "listStakeholders": return registerDoors.listStakeholders(on, token, { pageSize: 100 });
    case "searchStakeholders": return registerDoors.searchStakeholders(on, token, { keyword: String(seedTable("contacts")[0].row.lastname) });
    case "getPersonRecord": return registerDoors.getPersonRecord(on, token, personId);
    case "getOrganisationRecord": return registerDoors.getOrganisationRecord(on, token, organisationId);
    case "listOrganisationPeople": return registerDoors.listOrganisationPeople(on, token, organisationId);
    // F-034 CR-13 (D-13 item 5): retired values are the administrator's, so a fault test of this door asks for the pick list.
    case "listReferenceValues": return registerDoors.listReferenceValues(on, token, "role", {});
  }
}

/** One door on a system of its own with a store fault set, so the circuit breaker of one case never answers another. */
async function oneDoorWithFault(door: ReadDoor, fault: "throttled" | "down" | "slow"): Promise<DoorReply> {
  const own = await startSystem({ write: () => undefined });
  try {
    const token = await own.tokenFor(reader().user);
    expect(token.length).toBeGreaterThan(0);
    own.records.setFault(fault);
    return await callDoor(door, own);
  } finally {
    await own.stop();
  }
}

const problemTypes = () => ((followRef(REGISTER_CONTRACT, "#/components/schemas/Problem").node as Json).properties as Json).type as { enum: string[] };

/** A problem of the given type with the request id, and no page, record or internal detail. */
function expectProblem(reply: DoorReply, status: number, type: string, label: string): void {
  expect(reply.status, label).toBe(status);
  expect(String(reply.headers["content-type"]), label).toContain("application/problem+json");
  expect(reply.body.type, label).toBe(`urn:srih:problem:${type}`);
  expect(problemTypes().enum, label).toContain(reply.body.type);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  expect(reply.text, label).not.toMatch(/at \w+ \(|https?:\/\/|srih_|stack|retryable|category/);
  for (const partial of ["cards", "values", "linked", "details", "rolesSeen"]) expect(reply.body[partial], `${label} ${partial}`).toBeUndefined();
}

/** The ids a reply carries, from any of its lists. */
function idsOf(door: ReadDoor, body: Record<string, unknown>): string[] {
  if (door === "getPersonRecord" || door === "getOrganisationRecord") {
    const linked = body.linked as Record<string, Array<{ id: string }>>;
    return ["commitments", "issues", "risks", "documents"].flatMap((list) => linked[list].map((row) => `${list}:${row.id}`));
  }
  const rows = (door === "listReferenceValues" ? body.values : body.cards) as Array<{ id: string }>;
  return rows.map((row) => row.id);
}

describe("TS-42 the register's read doors in the duplicate and bad-data modes", () => {
  it("sim_mck_05 in duplicate mode each read door returns each record once", async () => {
    system.records.setFault("duplicate");
    try {
      for (const door of READ_DOORS) {
        const reply = await callDoor(door, system);
        expect(reply.status, door).toBe(200);
        const ids = idsOf(door, reply.body);
        expect(new Set(ids).size, door).toBe(ids.length);
      }
    } finally {
      system.records.setFault("none");
    }
  }, 120_000);

  it("sim_mck_05 in bad-data mode each read door gives 503 unavailable and no partial page", async () => {
    system.records.setFault("bad_data");
    try {
      for (const door of READ_DOORS) expectProblem(await callDoor(door, system), 503, "unavailable", door);
    } finally {
      system.records.setFault("none");
    }
  }, 120_000);
});

describe("TS-42 the register's read doors with the store throttled, down and slow", () => {
  it.each(READ_DOORS)("fr_028 a throttled store gives 429 throttled with Retry-After on %s", async (door) => {
    const reply = await oneDoorWithFault(door, "throttled");
    expectProblem(reply, 429, "throttled", door);
    const retryAfter = Number(reply.headers["retry-after"]);
    expect(retryAfter, door).toBeGreaterThanOrEqual(1);
    expect(retryAfter, door).toBeLessThanOrEqual(60);
  }, 120_000);

  it.each(READ_DOORS)("fr_028 a store that is down gives 503 unavailable on %s", async (door) => {
    expectProblem(await oneDoorWithFault(door, "down"), 503, "unavailable", door);
  }, 120_000);

  it.each(READ_DOORS)("fr_028 a slow store gives 503 unavailable on %s, after waiting", async (door) => {
    const started = Date.now();
    expectProblem(await oneDoorWithFault(door, "slow"), 503, "unavailable", door);
    expect(Date.now() - started, door).toBeGreaterThan(8_000);
  }, 120_000);
});
