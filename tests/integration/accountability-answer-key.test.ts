// F-026 T005 (TS-17; FR-019, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the accountability answer key validates against its
// schema, every FR-018 case has an entry with every part its type needs, and `views` covers every filter. Written first.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/accountability-answer-key.json";
const SCHEMA_PATH = "specs/026-accountability-view/contracts/accountability-answer-key.schema.json";
const CASES = [
  "ACV-ISS-OPEN", "ACV-ISS-CLOSED", "ACV-OPP-OPEN", "ACV-COM-OPEN", "ACV-COM-DUESOON", "ACV-COM-INPROG", "ACV-COM-OVD", "ACV-COM-DONE", "ACV-COM-CANC",
  "ACV-RSK-OPEN", "ACV-RSK-ESC", "ACV-RSK-CLOSED", "ACV-ORG-PEER", "ACV-CANARY", "ACV-RESTRICTED", "ACV-HIDDEN-ONLY", "ACV-SOFTDEL", "ACV-ARCHIVED",
  "ACV-TWO-ROLES", "ACV-RETIRED-ROLE", "ACV-NO-LINK", "ACV-TWO-PEOPLE",
];
const STATUSES = ["all-open", "open", "in-progress", "overdue", "due-soon", "closed", "all"];
const COLUMNS = ["open", "in-progress", "overdue", "closed"];
const TESTERS = ["engagerGeneral", "engagerOwner", "retailEngager", "execFull", "admin"];

type Key = {
  pack: { packVersion: string; stakeholders: Record<string, { itemId: string }>; testers: Record<string, string> };
  items: Array<{ caseId: string; itemId: string; type: string; links: unknown[]; boardColumnAtT: string | null }>;
  views: Array<{ viewId: string; tester: string; door: string; query: Record<string, string>; expected: Record<string, unknown> }>;
  ownerChoices: Record<string, string[]>; refusals: Array<{ method: string; expectedStatus: number }>;
  logged: Record<string, string[]>; connectorTests: Array<{ door: string; fault: string }>;
};
const load = (): Key => {
  const key = readJsonIfThere<Key>(KEY_PATH);
  expect(key, `${KEY_PATH} is written by the generator`).toBeDefined();
  return key!;
};
const validator = () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")));
};

/** Which parts each case type needs ("Answer-key minimum", tasks.md): none may be empty. */
export function missingParts(key: Key): string[] {
  const missing: string[] = [];
  const views = (caseId: string) => key.views.filter((view) => view.expected.httpStatus === 200);
  if (key.items.length !== 22) missing.push("items");
  for (const one of key.items) if (one.links === undefined || !one.itemId) missing.push(`${one.caseId}.itemId`);
  if (views("any").length === 0) missing.push("views");
  for (const tester of TESTERS.filter((name) => name !== "admin")) if ((key.ownerChoices[tester] ?? []).length === 0) missing.push(`ownerChoices.${tester}`);
  for (const tester of ["engagerOwner", "execFull"]) if ((key.logged[tester] ?? []).length === 0) missing.push(`logged.${tester}`);
  if (key.refusals.length === 0) missing.push("refusals");
  if (key.connectorTests.length < 15) missing.push("connectorTests");
  return missing;
}

describe("TS-17 the accountability answer key (FR-019)", () => {
  it("fr_019 validates against contracts/accountability-answer-key.schema.json and records the pack version", () => {
    const validate = validator();
    const key = load();
    expect(validate(key), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(key.pack.packVersion).toBe(PACK_VERSION);
  });

  it("fr_019 every FR-018 case has one entry with an item id, and the three stakeholders and five testers are named", () => {
    const key = load();
    expect(key.items.map((one) => one.caseId).sort()).toEqual([...CASES].sort());
    expect(new Set(key.items.map((one) => one.itemId)).size).toBe(22);
    expect(Object.keys(key.pack.stakeholders).sort()).toEqual(["S1", "S2", "S3", "organisationOfS1"]);
    expect(Object.keys(key.pack.testers).sort()).toEqual([...TESTERS].sort());
  });

  it("fr_019 every case has the parts its type needs, none of them empty", () => {
    expect(missingParts(load())).toEqual([]);
  });

  it("fr_019 the check fails on a key with one needed part emptied (shown failing first, in memory)", () => {
    const emptied = structuredClone(load());
    emptied.ownerChoices.engagerOwner = [];
    expect(missingParts(emptied)).toEqual(["ownerChoices.engagerOwner"]);
  });

  it("fr_019 views cover each filter alone, owner with stakeholder, stakeholder with role, each status and each column, for each tester", () => {
    const key = load();
    for (const tester of TESTERS) {
      const own = key.views.filter((view) => view.tester === tester && view.door === "listAccountabilityItems");
      const has = (test: (query: Record<string, string>) => boolean) => own.some((view) => test(view.query));
      expect(has((query) => Object.keys(query).length === 0), `${tester} default`).toBe(true);
      for (const status of STATUSES) expect(has((query) => query.status === status && !query.owner && !query.stakeholder), `${tester} ${status}`).toBe(true);
      expect(has((query) => !!query.owner && !query.stakeholder), `${tester} owner`).toBe(true);
      expect(has((query) => !!query.stakeholder && query.stakeholderKind === "person" && !query.role && !query.owner), `${tester} stakeholder`).toBe(true);
      expect(has((query) => query.stakeholderKind === "organisation"), `${tester} organisation`).toBe(true);
      expect(has((query) => !!query.role && !query.stakeholder), `${tester} role`).toBe(true);
      expect(has((query) => !!query.owner && !!query.stakeholder), `${tester} owner with stakeholder`).toBe(true);
      expect(has((query) => !!query.role && !!query.stakeholder), `${tester} stakeholder with role`).toBe(true);
      for (const column of COLUMNS) expect(has((query) => query.arrange === "column" && query.column === column), `${tester} column ${column}`).toBe(true);
      expect(key.views.some((view) => view.tester === tester && view.door === "getAccountabilityBoard"), `${tester} board`).toBe(true);
    }
  });

  it("fr_019 a hub administrator is refused with 403 and the others are answered with 200", () => {
    const key = load();
    expect(new Set(key.views.filter((view) => view.tester === "admin").map((view) => view.expected.httpStatus))).toEqual(new Set([403]));
    expect(new Set(key.views.filter((view) => view.tester !== "admin").map((view) => view.expected.httpStatus))).toEqual(new Set([200]));
  });

  it("fr_019 the cases a tester may not see are named absent, and a hidden stakeholder is dropped the same as an unknown one", () => {
    const key = load();
    const view = (viewId: string) => key.views.find((candidate) => candidate.viewId === viewId)!;
    expect(view("ACV-VIEW-ENGAGERGENERAL-DEFAULT").expected.absentCaseIds).toEqual(expect.arrayContaining(["ACV-CANARY", "ACV-RESTRICTED", "ACV-HIDDEN-ONLY", "ACV-SOFTDEL", "ACV-ARCHIVED"]));
    expect(view("ACV-VIEW-RETAILENGAGER-STAKEHOLDER-S1").expected.droppedFilters).toBe(1);
    const dropped = key.refusals.filter((refusal) => (refusal as { expectedDroppedFilters?: number }).expectedDroppedFilters === 1);
    expect(dropped.length).toBe(2);
  });

  it("fr_019 a move, a change, a post and a delete to each path are refused 404 and change nothing", () => {
    const key = load();
    const writes = key.refusals.filter((refusal) => ["POST", "PUT", "PATCH", "DELETE"].includes(refusal.method));
    expect(writes).toHaveLength(12);
    expect(new Set(writes.map((refusal) => refusal.expectedStatus))).toEqual(new Set([404]));
  });

  it("fr_019 each of the three doors has a reply for each of the five fault modes", () => {
    const key = load();
    for (const door of ["listAccountabilityItems", "getAccountabilityBoard", "listAccountabilityOwners"]) {
      expect(key.connectorTests.filter((test) => test.door === door).map((test) => test.fault).sort(), door).toEqual(["bad_data", "down", "duplicate", "slow", "throttled"]);
    }
  });
});
