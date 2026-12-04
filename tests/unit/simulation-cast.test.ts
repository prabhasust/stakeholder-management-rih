// Unit tests for the simulation cast built by data/synthetic/simulation-cast.ts:
// FR-032, FR-008, FR-023, SYN-PPL-01, PD-06, PD-07, T-UNIT-CAST.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { loadScreeningResources, normalFullName } from "../../data/synthetic/name-screening";
import { parseOfficeHolderList } from "../../data/synthetic/office-holder-list";
import { buildSimulationCast } from "../../data/synthetic/simulation-cast";
import type { AnswerKeyRecord, SyntheticDataPack } from "../../data/synthetic/types";
import { PACK_ID, PACK_VERSION } from "../helpers/pack-config";

const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as SyntheticDataPack;
const pools = JSON.parse(readFileSync("data/synthetic/persons/name-lists.json", "utf8"));
const resources = loadScreeningResources();
const list = parseOfficeHolderList(readFileSync("tests/fixtures/name-screening/test-office-holder-list.csv"), "test list").entries;
const build = () => buildSimulationCast({
  packId: PACK_ID, packVersion: PACK_VERSION,
  names: { fixedSeed: pack.fixedSeed, pools, resources, list, castPersons: pack.syntheticPersons, listKind: "test list" },
});
const { cast, testOnlyTarget, answerKey } = build();

const poolNames = Object.values(pools.groups as Record<string, { givenNames: string[]; familyNames: string[] }>);
const givenNames = new Set(poolNames.flatMap((group) => group.givenNames));
const familyNames = new Set(poolNames.flatMap((group) => group.familyNames));

describe("F-043 simulation cast", () => {
  it("FR-032 produces the minimum cast of nine people with the roles the scenarios need", () => {
    expect(cast.people).toHaveLength(9);
    expect(cast.people.map((person) => person.personId)).toEqual(Array.from({ length: 9 }, (_, index) => `PERSON-00${index + 1}`));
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

  it("PD-06 every name comes from F-048's name lists, none repeats and none is a name in the Local cast", () => {
    const names = cast.people.map((person) => person.inventedName);
    expect(new Set(names).size).toBe(9);
    const castFullNames = new Set(pack.syntheticPersons.map((person) => normalFullName(person.inventedName, resources)));
    for (const name of names) {
      const [given, family] = name.split(" ");
      expect(givenNames.has(given)).toBe(true);
      expect(familyNames.has(family)).toBe(true);
      expect(castFullNames.has(normalFullName(name, resources))).toBe(false);
    }
  });

  it("PD-06 the file says the names were screened against the test list, and carries the pack version", () => {
    expect(cast.screening).toBe("screened against a test list only");
    expect(cast.marker).toBe("SIMULATED DATA");
    expect(cast.packVersion).toBe(PACK_VERSION);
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
    const committedText = readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8");
    const committed = JSON.parse(committedText) as typeof cast;
    expect(committedText).toBe(`${canonicalJson(committed)}\n`);
    // F-009 CR-F009-05 adds the directory people after these nine (tests/unit/f009-engine-planned-change.test.ts).
    expect(canonicalJson({ ...committed, people: committed.people.slice(0, cast.people.length) })).toBe(canonicalJson(cast));
  });
});
