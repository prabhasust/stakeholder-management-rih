// CR-F009-05 (convergence feedback 1, item 3; F-009 FR-017, FR-019, SC-009; F-043 FR-032, FR-035, additive): the
// generator adds the pack's change users and the seeded UST support administrators to F-043's simulation cast, and
// `identity.change` gains the action `planned`, which names one change record by its change id. F-043's own nine
// people and its other actions are unchanged. Synthetic data only.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ChangeRecordsFile } from "../../data/synthetic/directory/generate-directory-changes";
import type { SimulationCastFile } from "../../data/synthetic/simulation-cast";
import { isKnownAction } from "../../mocks/scenario-engine/event-catalogue";
import { buildEngineEvent } from "../../mocks/scenario-engine/event-player";
import { loadScenarioContext, validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import { ScenarioRefusal, type ScenarioStep } from "../../mocks/scenario-engine/types";

const cast = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as SimulationCastFile;
const testOnlyTarget = JSON.parse(readFileSync("data/synthetic/generated/simulation/sim-test-only-target.json", "utf8")) as SimulationCastFile;
const changes = JSON.parse(readFileSync("data/synthetic/seeds/sys-001-changes.json", "utf8")) as ChangeRecordsFile;
const identitySeed = JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as {
  records: Array<{ itemKind: string; personaKey: string | null; realInterfaceForm: Record<string, unknown> }>;
};
const users = identitySeed.records.filter((record) => record.itemKind === "user").map((record) => record.realInterfaceForm);
const userById = new Map(users.map((user) => [String(user.id), user]));
const supportAdministratorIds = identitySeed.records
  .filter((record) => record.itemKind === "user" && record.personaKey === "ust-support-administrator")
  .map((record) => String(record.realInterfaceForm.id));

const addressOf = (directoryObjectId: string) => String(userById.get(directoryObjectId)?.userPrincipalName);
const scenarioWith = (...steps: Array<Record<string, unknown>>) => ({ scenario: "t", mode: "fast", steps, trace: ["FR-019"] });

function refusalOf(raw: unknown): ScenarioRefusal {
  try { validateScenario(raw); } catch (error) { return error as ScenarioRefusal; }
  throw new Error("the scenario was accepted");
}

describe("CR-F009-05 the change users and support administrators join F-043's cast", () => {
  it("CR-F009-05 FR-019 every user of a change record and both seeded UST support administrators is a cast person, by their seed address", () => {
    const castAddresses = new Set(cast.people.map((person) => person.address));
    const needed = [...new Set([...changes.changes.map((record) => record.directoryObjectId), ...supportAdministratorIds])];
    expect(supportAdministratorIds).toHaveLength(2);
    for (const id of needed) expect(castAddresses.has(addressOf(id)), id).toBe(true);
  });

  it("CR-F009-05 F-043's nine people come first and are unchanged; each added person has the next person number", () => {
    expect(cast.people.slice(0, 9).map((person) => person.personId)).toEqual(Array.from({ length: 9 }, (_, index) => `PERSON-00${index + 1}`));
    const added = cast.people.slice(9);
    expect(added.length).toBeGreaterThan(0);
    added.forEach((person, index) => expect(person.personId).toBe(`PERSON-${String(10 + index).padStart(3, "0")}`));
    expect(new Set(cast.people.map((person) => person.address)).size).toBe(cast.people.length);
  });

  it("CR-F009-05 SYN-SEED-01 an added person carries the seed's invented name and account state, and no new person", () => {
    for (const person of cast.people.slice(9)) {
      const seedUser = users.find((user) => user.userPrincipalName === person.address);
      expect(seedUser, person.personId).toBeDefined();
      expect(person.inventedName).toBe(seedUser!.displayName);
      expect(person.accountState).toBe(seedUser!.accountEnabled ? "active" : "inactive");
      expect(person.side).toBe("client");
      expect(person.address.endsWith("@evo-sim.example")).toBe(true);
    }
  });

  it("CR-F009-05 the support administrators keep their role; every other added person is a directory change user", () => {
    for (const person of cast.people.slice(9)) {
      const id = String(users.find((user) => user.userPrincipalName === person.address)!.id);
      expect(person.role).toBe(supportAdministratorIds.includes(id) ? "support-administrator" : "directory-change-user");
    }
  });

  it("CR-F009-05 FR-032 the test-only target carries the same people as the cast", () => {
    expect(testOnlyTarget.people).toEqual(cast.people);
  });
});

describe("CR-F009-05 identity.change gains the action planned (F-043 FR-035, additive)", () => {
  const joiner = changes.changes.find((record) => record.changeKind === "joiner")!;
  const plannedStep = { id: "joiner", at: "Mon 09:00", event: "identity.change", action: "planned", user: addressOf(joiner.directoryObjectId), change: joiner.changeId };

  it("CR-F009-05 FR-035 planned is a known action; joiner, mover and leaver still are", () => {
    for (const action of ["planned", "joiner", "mover", "leaver"]) expect(isKnownAction("identity.change", action), action).toBe(true);
  });

  it("CR-F009-05 a planned step naming a cast user and a change id is accepted", () => {
    expect(validateScenario(scenarioWith(plannedStep)).steps[0]).toMatchObject({ action: "planned", change: joiner.changeId });
  });

  it("CR-F009-05 a planned step without a change id is refused, naming the field", () => {
    const { change: _change, ...withoutChange } = plannedStep;
    expect(refusalOf(scenarioWith(withoutChange))).toMatchObject({ rule: "schema-violation", stepIndex: 1, field: "change" });
  });

  it("CR-F009-05 a change id on a joiner step is refused: only planned uses it", () => {
    expect(refusalOf(scenarioWith({ ...plannedStep, action: "joiner" }))).toMatchObject({ rule: "schema-violation", field: "change" });
  });

  it("CR-F009-05 a change id that is not a pack change id is refused by the schema", () => {
    expect(refusalOf(scenarioWith({ ...plannedStep, change: "../CHG-1" }))).toMatchObject({ rule: "schema-violation", field: "change" });
  });

  it("CR-F009-05 FR-010 the engine event carries the change id in its details", () => {
    const event = buildEngineEvent({
      step: plannedStep as ScenarioStep, stepIndex: 1, scenarioRunId: "a".repeat(32), simulatedTime: "2026-12-07T09:00:00+11:00",
      requestIdentifier: "0b9a3f0e-5f5c-4a3e-9d0e-3f5f1f0a7a11", context: loadScenarioContext(), references: {}, today: new Date("2026-12-09T10:00:00+11:00"),
    });
    expect(event).toMatchObject({ eventType: "identity.change", action: "planned", details: { change: joiner.changeId } });
    expect(event.people).toEqual([expect.objectContaining({ role: "user", address: addressOf(joiner.directoryObjectId) })]);
  });

  it("CR-F009-05 the F-043 contract lists planned with user and change", () => {
    const schema = JSON.parse(readFileSync("specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json", "utf8"));
    expect(schema["x-fields-by-event"]["identity.change"].planned).toBe("user, change");
    expect(schema.$defs.ScenarioStep.properties.change.pattern).toBe("^CHG-SIM-[0-9]{3}$");
  });
});
