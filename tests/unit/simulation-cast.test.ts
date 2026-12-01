// Unit tests for the simulation cast built by data/synthetic/simulation-cast.ts:
// FR-032, FR-008, FR-023, SYN-PPL-01, PD-06, PD-07, T-UNIT-CAST.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { buildSimulationCast } from "../../data/synthetic/simulation-cast";
import type { AnswerKeyRecord, SyntheticPerson } from "../../data/synthetic/types";

const syntheticPersons = JSON.parse(readFileSync("data/synthetic/persons/cast.json", "utf8")) as SyntheticPerson[];
const build = () => buildSimulationCast({ packId: "srih-f003-synthetic-pack", packVersion: "1.1.0", syntheticPersons });
const { cast, testOnlyTarget, answerKey } = build();

const castNames = syntheticPersons.map((person) => person.inventedName.split(" "));
const givenNames = new Set(castNames.map(([given]) => given));
const familyNames = new Set(castNames.map(([, family]) => family));

describe("F-043 simulation cast", () => {
  it("FR-032 produces the minimum cast of nine people: 3 existing and 6 new", () => {
    expect(cast.people).toHaveLength(9);
    const existing = cast.people.filter((person) => syntheticPersons.some((original) => original.personId === person.personId));
    expect(existing.map((person) => person.personId)).toEqual(["PERSON-001", "PERSON-002", "PERSON-003"]);
    const count = (role: string) => cast.people.filter((person) => person.role === role).length;
    expect(count("official")).toBe(2);
    expect(count("engager")).toBe(2);
    expect(count("support-administrator")).toBe(1);
    expect(count("pam-approver")).toBe(1);
    expect(count("retail-probe-user")).toBe(3);
  });

  it("FR-008 PERSON-003 starts inactive, the joiner sample's user; every other person starts active", () => {
    for (const person of cast.people) {
      expect(person.accountState).toBe(person.personId === "PERSON-003" ? "inactive" : "active");
    }
  });

  it("PD-06 every new name pairs a cast given name with a cast family name, and no name repeats", () => {
    const names = cast.people.map((person) => person.inventedName);
    expect(new Set(names).size).toBe(9);
    for (const name of names) {
      const [given, family] = name.split(" ");
      expect(givenNames.has(given)).toBe(true);
      expect(familyNames.has(family)).toBe(true);
    }
  });

  it("PD-06 the file says the names are not screened", () => {
    expect(cast.screening).toBe("not-screened");
    expect(cast.marker).toBe("SIMULATED DATA");
    expect(cast.packVersion).toBe("1.1.0");
  });

  it("PD-07 the three probe users hold the retail-facing scope, on the client side", () => {
    const probeUsers = cast.people.filter((person) => person.role === "retail-probe-user");
    for (const user of probeUsers) {
      expect(user.scope).toBe("stakeholder:retail-facing");
      expect(user.side).toBe("client");
    }
    expect(cast.probe.userIds.sort()).toEqual(probeUsers.map((user) => user.personId).sort());
    expect(cast.probe.serviceIdentity).toEqual({
      identityId: "retail-probe-service",
      personaId: "MOCK-RETAIL-PROBE-SERVICE",
      scope: "stakeholder:retail-facing",
    });
  });

  it("FR-023 seven probe targets, one per door, each a sensitive item outside the retail-facing scope", () => {
    const doors = cast.probe.targets.map((target) => target.door).sort();
    expect(doors).toEqual([
      "assistant", "backend-for-frontend", "connector-endpoints", "document-links",
      "records-interface", "reports", "webhook-entry-point",
    ]);
    for (const target of cast.probe.targets) {
      expect(target.itemSensitivity).toBe("sensitive");
      expect(target.itemScope).not.toBe("stakeholder:retail-facing");
      const item = cast.items.find((candidate) => candidate.itemId === target.itemId);
      expect(item?.sensitivity).toBe("sensitive");
      expect(item?.scope).toBe(target.itemScope);
    }
  });

  it("FR-010 the new item kinds exist and every item carries the simulated-data marking", () => {
    const kinds = new Set(cast.items.map((item) => item.kind));
    for (const kind of ["directory-change", "policy-item", "consultation", "submission"]) expect(kinds.has(kind as never)).toBe(true);
    for (const item of cast.items) {
      expect(item.simulatedMarking).toBe(true);
      expect(JSON.stringify(item.realInterfaceForm)).toMatch(/SIMULATED DATA/);
    }
    expect(cast.items.some((item) => item.handedItem === true)).toBe(true);
  });

  it("FR-010 includes a restricted letter that the restricted-letter scenario plays", () => {
    const restricted = cast.items.filter((item) => item.sensitivity === "restricted");
    expect(restricted).toHaveLength(1);
    expect(restricted[0].handedItem).toBe(true);
  });

  it("FR-032 every played and probe item is in the answer key", () => {
    const keyed = new Set(answerKey.map((record: AnswerKeyRecord) => record.itemId));
    for (const item of cast.items) expect(keyed.has(item.itemId)).toBe(true);
    const committed = JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as AnswerKeyRecord[];
    const committedIds = new Set(committed.map((record) => record.itemId));
    for (const item of cast.items) expect(committedIds.has(item.itemId)).toBe(true);
  });

  it("FR-032 the test-only target carries the same people and probe, and only the handed items", () => {
    expect(testOnlyTarget.people).toEqual(cast.people);
    expect(testOnlyTarget.probe).toEqual(cast.probe);
    expect(testOnlyTarget.items.every((item) => item.handedItem === true)).toBe(true);
  });

  it("FR-032 two builds give byte-identical output, and the committed file is that output", () => {
    expect(canonicalJson(build().cast)).toBe(canonicalJson(cast));
    const committed = readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8");
    expect(committed).toBe(`${canonicalJson(cast)}\n`);
  });
});
