// F-014 T018 (TS-42 write part; FR-027, SIM-MCK-05, NFR-INT-03): each register write door under the records mock's
// fault modes gives the reply F-013's form turns into its busy, not-saved or could-not-confirm message, and nothing
// saved before is lost (the record is read again after the fault):
// - throttled → 429 throttled with Retry-After of 1 to 60 seconds ("busy");
// - down, and bad data → 503 unavailable ("not saved");
// - slow (the connector's time limit reached) → 503 outcome_unknown ("could not confirm"), never a success;
// - duplicate → the write succeeds once.
// One part per door, so each passes as its task builds the door: createPerson, updatePerson, createOrganisation and
// updateOrganisation (T019), the owner doors (T021), archive (T029), confirm (T033), the reference-value doors (T035).
// CON-08's circuit breaker opens after five failures, so each throttled, down and slow case gets a fresh system (as
// F-013's form test does).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ROLE_RIGHTS, type RoleId } from "../../packages/access-model";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { factsOfSeed, mayDo, newOrganisationBody, newPersonBody } from "../support/register-writes";

type Fault = "throttled" | "down" | "slow" | "bad_data";

/** A seeded user holding a right with grant condition `any` on a class, so every stakeholder door's decision allows. */
function userWith(action: "edit" | "create", kindClass: "business" | "configuration"): string {
  const holdsGrant = (roles: readonly string[]) =>
    roles.some((role) => ROLE_RIGHTS[role as RoleId][action].some((grant) => grant.kindClass === kindClass && grant.condition === "any"));
  // A business right needs a scope to act in; a configuration right does not.
  const user = seededUsers().find((candidate) => holdsGrant(candidate.roles) && (kindClass === "configuration" || candidate.scopes.length > 0));
  if (!user) throw new Error(`No seeded user may ${action} ${kindClass} records.`);
  return user.hubUserId;
}

/** One write door's call, made ready on a system before the fault is set (its reads and versions taken then). */
interface WriteCase {
  door: string;
  user: () => string;
  /** The stored row the case could change, read again after the fault; undefined for a create. */
  target?: (user: string) => { entitySet: string; id: string };
  prepare: (on: StartedSystem, token: string, user: string) => Promise<() => Promise<DoorReply>>;
}

const steward = () => userWith("edit", "business");
/** A user who may confirm some unverified stakeholder (F-006 approve and edit), and the first such record they may open. */
function confirmer(wanted?: string): { user: string; row: SeedRow } {
  const unverified = [...seedTable("contacts"), ...seedTable("accounts")].filter((row) => row.row.statecode !== 1 && row.row.srih_verified === false);
  for (const user of wanted === undefined ? seededUsers().map((candidate) => candidate.hubUserId) : [wanted]) {
    const row = unverified.find((candidate) => userMayOpen(user, candidate) && mayDo(user, "approve", factsOfSeed(candidate)) && mayDo(user, "edit", factsOfSeed(candidate)));
    if (row !== undefined) return { user, row };
  }
  throw new Error("No seeded user may confirm an unverified stakeholder.");
}
const administrator = () => userWith("create", "configuration");
const personFor = (user: string) => seedTable("contacts").find((row) => row.row.statecode !== 1 && row.row.srih_persontype !== "internal" && userMayOpen(user, row))!;
/** An organisation of a team scope (the one a new record may take) that the user may open. */
const organisationFor = (user: string) => seedTable("accounts")
  .find((row) => row.row.statecode !== 1 && ["network", "retail-facing"].includes(String(row.record.scope)) && userMayOpen(user, row))!;
const versionOf = async (on: StartedSystem, token: string, kind: "people" | "organisations", id: string) => {
  const page = kind === "people" ? await registerDoors.getPersonRecord(on, token, id) : await registerDoors.getOrganisationRecord(on, token, id);
  return String(page.body.version);
};
const write = (on: StartedSystem, token: string, method: string, path: string, body: unknown, version?: string) => () =>
  callBackend(on, token, method, path, { body, headers: { "idempotency-key": randomUUID(), ...(version === undefined ? {} : { "if-match": version }) } });

const WRITE_CASES: readonly WriteCase[] = [
  {
    door: "createPerson", user: steward,
    prepare: async (on, token, user) => {
      const organisation = organisationFor(user);
      return write(on, token, "POST", "/api/v1/register/people", newPersonBody(organisation.id, String(organisation.record.scope), "general"));
    },
  },
  {
    door: "updatePerson", user: steward, target: (user) => ({ entitySet: "contacts", id: personFor(user).id }),
    prepare: async (on, token, user) => {
      const person = personFor(user);
      return write(on, token, "PATCH", `/api/v1/register/people/${person.id}`, { positionTitle: "Changed in a fault" }, await versionOf(on, token, "people", person.id));
    },
  },
  {
    door: "createOrganisation", user: steward,
    prepare: async (on, token, user) => {
      const organisation = organisationFor(user);
      return write(on, token, "POST", "/api/v1/register/organisations", newOrganisationBody(organisation, String(organisation.record.scope), "general"));
    },
  },
  {
    door: "updateOrganisation", user: steward, target: (user) => ({ entitySet: "accounts", id: organisationFor(user).id }),
    prepare: async (on, token, user) => {
      const organisation = organisationFor(user);
      // An active organisation type other than its own (the pack's only other stakeholder group is retired, which the
      // door rightly refuses, FR-026).
      const active = new Set(seedTable("srih_categories").filter((row) => row.row.srih_active !== false).map((row) => row.id));
      const otherType = seedTable("accounts").map((row) => String(row.row.srih_organisationtype))
        .find((type) => active.has(type) && type !== String(organisation.row.srih_organisationtype));
      return write(on, token, "PATCH", `/api/v1/register/organisations/${organisation.id}`, { organisationType: otherType }, await versionOf(on, token, "organisations", organisation.id));
    },
  },
  {
    door: "changePrimaryOwner", user: steward, target: (user) => ({ entitySet: "contacts", id: personFor(user).id }),
    prepare: async (on, token, user) => {
      const person = personFor(user);
      return write(on, token, "PUT", `/api/v1/register/people/${person.id}/primary-owner`, { user }, await versionOf(on, token, "people", person.id));
    },
  },
  {
    door: "addSecondaryOwner", user: steward, target: (user) => ({ entitySet: "contacts", id: personFor(user).id }),
    prepare: async (on, token, user) => write(on, token, "POST", `/api/v1/register/people/${personFor(user).id}/secondary-owners`, { user }),
  },
  {
    door: "endSecondaryOwner", user: steward, target: (user) => ({ entitySet: "contacts", id: personFor(user).id }),
    prepare: async (on, token, user) => {
      const person = personFor(user);
      const secondaryOf = async () => ((await registerDoors.getPersonRecord(on, token, person.id)).body.owners?.secondary ?? [])[0] as { assignmentId: string; version: string } | undefined;
      // A person with no secondary owner gets one first (the user, as the add case does), before the fault is set.
      if ((await secondaryOf()) === undefined) await write(on, token, "POST", `/api/v1/register/people/${person.id}/secondary-owners`, { user })();
      const secondary = (await secondaryOf())!;
      return write(on, token, "POST", `/api/v1/register/people/${person.id}/secondary-owners/${secondary.assignmentId}/end`, undefined, secondary.version);
    },
  },
  {
    door: "archiveStakeholder", user: steward, target: (user) => ({ entitySet: "contacts", id: personFor(user).id }),
    prepare: async (on, token, user) => {
      const person = personFor(user);
      return write(on, token, "POST", `/api/v1/register/people/${person.id}/archive`, undefined, await versionOf(on, token, "people", person.id));
    },
  },
  {
    // Confirm needs an unverified record that the user may edit and approve (F-006, grant on an unverified stakeholder).
    door: "confirmStakeholder", user: () => confirmer().user, target: (user) => ({ entitySet: confirmer(user).row.entitySet, id: confirmer(user).row.id }),
    prepare: async (on, token, user) => {
      const { row } = confirmer(user);
      const kind = row.entitySet === "contacts" ? "people" : "organisations";
      return write(on, token, "POST", `/api/v1/register/${kind}/${row.id}/confirm`, undefined, await versionOf(on, token, kind, row.id));
    },
  },
  {
    door: "addReferenceValue", user: administrator,
    prepare: async (on, token) => write(on, token, "POST", "/api/v1/register/reference-values/stakeholder-group", { name: `Test group ${randomUUID().slice(0, 6)}` }),
  },
  {
    door: "changeReferenceValue", user: administrator,
    target: () => ({ entitySet: "srih_stakeholdergroups", id: seedTable("srih_stakeholdergroups").find((row) => row.row.srih_active !== false)!.id }),
    prepare: async (on, token) => {
      const group = seedTable("srih_stakeholdergroups").find((row) => row.row.srih_active !== false)!;
      const values = await registerDoors.listReferenceValues(on, token, "stakeholder-group", { includeRetired: true, pageSize: 100 });
      const version = (values.body.values as Array<{ id: string; version: string }> | undefined)?.find((value) => value.id === group.id)?.version ?? "1";
      return write(on, token, "PATCH", `/api/v1/register/reference-values/stakeholder-group/${group.id}`, { name: `Renamed ${randomUUID().slice(0, 6)}` }, version);
    },
  },
];

/** One door on a system of its own: the call made ready, the fault set, the call sent, the fault cleared, the row reread. */
async function oneWriteWithFault(writeCase: WriteCase, fault: Fault): Promise<{ reply: DoorReply; unchanged: boolean; tookMs: number }> {
  const own = await startSystem({ write: () => undefined });
  try {
    return await faultOn(own, writeCase, fault);
  } finally {
    await own.stop();
  }
}

async function faultOn(on: StartedSystem, writeCase: WriteCase, fault: Fault | "duplicate") {
  const user = writeCase.user();
  const token = await on.tokenFor(user);
  const send = await writeCase.prepare(on, token, user);
  const target = writeCase.target?.(user);
  const before = target === undefined ? undefined : on.records.readRow(target.entitySet, target.id);
  on.records.setFault(fault);
  const started = Date.now();
  let reply: DoorReply;
  try {
    reply = await send();
  } finally {
    on.records.setFault("none");
  }
  const tookMs = Date.now() - started;
  const after = target === undefined ? undefined : on.records.readRow(target.entitySet, target.id);
  return { reply, unchanged: JSON.stringify(before) === JSON.stringify(after), tookMs };
}

/** A problem reply of the type, with nothing of a record in it. */
function expectProblem(reply: DoorReply, status: number, type: string, label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(status);
  expect(reply.body.type, label).toBe(`urn:srih:problem:${type}`);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  for (const part of ["id", "version", "details", "owners"]) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
}

describe("TS-42 each write door with the store throttled, down or slow", () => {
  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("fr_027 throttled: %s gives 429 throttled with Retry-After, nothing lost", async (door, writeCase) => {
    const { reply, unchanged } = await oneWriteWithFault(writeCase, "throttled");
    expectProblem(reply, 429, "throttled", door);
    const retryAfter = Number(reply.headers["retry-after"]);
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(60);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("fr_027 down: %s gives 503 unavailable, nothing lost", async (door, writeCase) => {
    const { reply, unchanged } = await oneWriteWithFault(writeCase, "down");
    expectProblem(reply, 503, "unavailable", door);
    expect(unchanged, door).toBe(true);
  }, 120_000);

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("fr_027 slow: %s gives 503 outcome_unknown after waiting, never a success", async (door, writeCase) => {
    const { reply, tookMs } = await oneWriteWithFault(writeCase, "slow");
    expectProblem(reply, 503, "outcome_unknown", door);
    expect(tookMs).toBeGreaterThan(8_000);
  }, 180_000);
});

describe("TS-42 each write door in the bad-data and duplicate modes", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("sim_mck_05 bad data: %s gives 503 unavailable, nothing lost", async (door, writeCase) => {
    const { reply, unchanged } = await faultOn(system, writeCase, "bad_data");
    expectProblem(reply, 503, "unavailable", door);
    expect(unchanged, door).toBe(true);
    system.records.reset();
  }, 120_000);

  it.each(WRITE_CASES.map((writeCase) => [writeCase.door, writeCase] as const))("sim_mck_05 duplicate: %s succeeds once", async (door, writeCase) => {
    const { reply } = await faultOn(system, writeCase, "duplicate");
    expect([200, 201], `${door}: ${reply.text}`).toContain(reply.status);
    system.records.reset();
  }, 120_000);
});
