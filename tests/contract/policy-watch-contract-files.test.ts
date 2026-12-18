// F-045 T003 (T-CTR-01, file part; FR-016, NFR-001, DEC-F045-16): the contract files parse, name the seven operations,
// and the validators built from them refuse a property the contract does not declare.
// These files are approved at G3, so the tests pass when written; the added-property cases are their proof.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import {
  operationIdsInContract,
  POLICY_WATCH_ANSWER_KEY_SCHEMA,
  POLICY_WATCH_OPERATION_IDS,
  validatePolicyWatchReply,
} from "../helpers/policy-watch-contract";

/** One entry the answer key schema must accept. Synthetic ids only. */
const goodEntry = {
  caseId: "org-with-no-people",
  itemIds: ["PACK-ITEM-720001"],
  seededBackends: ["SYS-013"],
  users: [
    {
      hubUserId: "0e5a1000-0000-5000-8000-3857451c9da2",
      seesItem: true,
      suggestedPeople: [],
      suggestedIssues: [],
      notShown: [],
    },
  ],
  serviceIdentity: { mayRead: ["CON-15"], mayWrite: ["srih_watchitem"], neverRead: ["contact"], callsCon16: false },
  expectedResults: [{ test: "T-SUG-01", expected: "No suggestion is shown." }],
};

function compileEntryCheck() {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  const schema = JSON.parse(readFileSync(POLICY_WATCH_ANSWER_KEY_SCHEMA, "utf8")) as Record<string, unknown>;
  ajv.addSchema(schema);
  const check = ajv.getSchema(`${String(schema.$id)}#/$defs/Entry`);
  if (check === undefined) throw new Error("The answer key schema has no Entry definition.");
  return check;
}

describe("F-045 contract files (T-CTR-01, FR-016)", () => {
  it("FR-016: the openapi file names the 7 operation ids", () => {
    expect(operationIdsInContract()).toEqual([...POLICY_WATCH_OPERATION_IDS]);
  });

  it("FR-018: the answer key schema compiles and accepts one good entry", () => {
    expect(compileEntryCheck()(goodEntry)).toBe(true);
  });

  it("FR-018: the answer key schema refuses the same entry with one added property", () => {
    expect(compileEntryCheck()({ ...goodEntry, unexpected: true })).toBe(false);
  });

  it("FR-016: the reply validator accepts a declared reply and refuses an undeclared property", () => {
    const page = { items: [], sourceHealth: { latestReadFailed: false } };
    expect(validatePolicyWatchReply("listWatchItems", 200, page)).toEqual([]);
    expect(validatePolicyWatchReply("listWatchItems", 200, { ...page, extra: 1 })).not.toEqual([]);
    expect(validatePolicyWatchReply("listWatchItems", 200, { items: [] })).not.toEqual([]);
  });

  it("FR-016: the reply validator reports a status the contract does not declare", () => {
    expect(validatePolicyWatchReply("listWatchItems", 418, {})).not.toEqual([]);
  });
});
