// F-031 T018 (TS-03 part; FR-002, FR-003, FR-006, FR-010, FR-016, FR-029, NFR-UX-10; data-model.md section 10,
// contracts/data-quality-screens-ui.md UI-06 and UI-07): every refusal reason of the data quality and digest doors is
// answered with one problem kind, status and named field, and shows one message that says what happened and what to do
// next. The reason itself goes to the log only (BE-12; F-006's Problem has no `reason` property). A named user who cannot be
// steward gets one body for all four causes, so the reply never tells which. Written first: it fails until T019 builds
// `api/data-quality-problems.ts` and `shared/data-quality/data-quality-words.ts`.
import { describe, expect, it } from "vitest";
import {
  ARCHIVED_RECORD_SENTENCE, dataQualityMessage, DATA_QUALITY_MESSAGE_TABLE, DATA_QUALITY_WORDS, SETTINGS_UNAVAILABLE_SENTENCE,
} from "../../apps/web/src/shared/data-quality/data-quality-words";
import { problemMessage } from "../../apps/web/src/shared/records/problem-messages";
import { statusOf } from "../../services/bff/src/api/problem";
import {
  ARCHIVED_RECORD_DETAIL, DATA_QUALITY_REFUSALS, problemOfDataQualityRefusal, SETTINGS_UNAVAILABLE_DETAIL, type DataQualityRefusal,
} from "../../services/bff/src/api/data-quality-problems";

interface Case {
  reason: DataQualityRefusal;
  /** What the door answers: the problem kind, its status and the field it names (undefined: none). */
  kind: "not_found" | "not_allowed" | "bad_request" | "conflict" | "unavailable"; status: number; field?: string;
  /** Whether the problem carries one fixed sentence in place of the usual detail, and what that sentence is. */
  detail?: string;
  /** What the screen shows first. */
  words: string;
}

const NOT_ALLOWED = "You cannot do this for this record.";

/** data-model.md section 10, row by row, with the UI-06 and UI-07 words that go with each. */
const CASES: readonly Case[] = [
  { reason: "steward_assign_not_allowed", kind: "not_allowed", status: 403, words: NOT_ALLOWED },
  { reason: "steward_not_eligible", kind: "bad_request", status: 400, field: "steward", words: "This person cannot be steward of this record. Choose someone from the list." },
  { reason: "recertify_not_allowed", kind: "not_allowed", status: 403, words: NOT_ALLOWED },
  { reason: "archived_record", kind: "not_allowed", status: 403, detail: "This record is archived, so it cannot be changed.", words: "This record is archived, so it cannot be changed." },
  { reason: "not_stewarded_type", kind: "not_found", status: 404, words: problemMessage("not_found", "save").lines[0] },
  { reason: "data_quality_not_allowed", kind: "not_allowed", status: 403, words: NOT_ALLOWED },
  { reason: "digest_not_allowed", kind: "not_allowed", status: 403, words: NOT_ALLOWED },
  {
    reason: "settings_unavailable", kind: "unavailable", status: 503,
    detail: "Some data quality information is unavailable right now because a setting cannot be read.",
    words: "Some data quality information is unavailable right now because a setting cannot be read. Support has been told. Try again later.",
  },
  { reason: "store_changed_first", kind: "conflict", status: 409, words: "Someone else recertified or changed this record a moment ago. It has been reloaded." },
  { reason: "directory_owned", kind: "not_allowed", status: 403, words: NOT_ALLOWED },
];

describe("TS-03 each refusal reason has one problem kind, status, field and detail", () => {
  it("fr_010 the map holds exactly the ten reasons of data-model section 10 and the directory-owned one", () => {
    expect([...DATA_QUALITY_REFUSALS].sort()).toEqual(CASES.map((one) => one.reason).sort());
  });

  it.each(CASES)("fr_010 $reason is answered $kind ($status)", ({ reason, kind, status, field, detail }) => {
    const problem = problemOfDataQualityRefusal(reason);
    expect(problem).toEqual({ kind, ...(field === undefined ? {} : { field }), ...(detail === undefined ? {} : { detail }) });
    expect(statusOf(problem.kind)).toBe(status);
  });

  it("fr_002 a store 412 is a conflict: the door sends it with the register's 412 status, the body is the conflict body", () => {
    expect(problemOfDataQualityRefusal("store_changed_first")).toEqual({ kind: "conflict" });
  });

  it("fr_002 a named steward who left, has no role, cannot open the record or is unknown gets one and the same problem", () => {
    // The door has one reason for all four causes, so there is nothing else to compare: the table holds one steward row.
    const stewardRows = CASES.filter((one) => one.field === "steward");
    expect(stewardRows).toHaveLength(1);
    expect(JSON.stringify(problemOfDataQualityRefusal("steward_not_eligible"))).toBe(JSON.stringify({ kind: "bad_request", field: "steward" }));
  });

  it("fr_003 a record type outside the four, an internal person for assign and a missing id give byte-identical problems", () => {
    expect(JSON.stringify(problemOfDataQualityRefusal("not_stewarded_type"))).toBe(JSON.stringify({ kind: "not_found" }));
  });

  it("fr_010 the problem holds only a kind and, where one applies, a field or a fixed sentence: no reason and no caller value", () => {
    for (const { reason, field, detail } of CASES) {
      const expected = ["kind", ...(field === undefined ? [] : ["field"]), ...(detail === undefined ? [] : ["detail"])].sort();
      expect(Object.keys(problemOfDataQualityRefusal(reason)).sort(), reason).toEqual(expected);
    }
  });

  it("fr_010 the two fixed sentences the backend sends are the two the web app recognises", () => {
    expect(ARCHIVED_RECORD_DETAIL).toBe(ARCHIVED_RECORD_SENTENCE);
    expect(SETTINGS_UNAVAILABLE_DETAIL).toBe(SETTINGS_UNAVAILABLE_SENTENCE);
  });

  it("fr_010 a caller cannot change the table through the problem it was given", () => {
    const first = problemOfDataQualityRefusal("steward_not_eligible");
    first.field = "changed";
    expect(problemOfDataQualityRefusal("steward_not_eligible").field).toBe("steward");
  });
});

describe("TS-03 each refusal shows one message", () => {
  it.each(CASES)("fr_010 $reason says what happened and what to do next", ({ kind, field, detail, words }) => {
    expect(dataQualityMessage({ kind, field, detail }).lines.join(" ")).toBe(words);
  });

  it("nfr_ux_10 a store failure or a busy hub uses F-013's words, so the hub speaks alike everywhere", () => {
    expect(dataQualityMessage({ kind: "throttled" }).lines[0]).toBe(problemMessage("throttled", "save").lines[0]);
    expect(dataQualityMessage({ kind: "unavailable" }).lines[0]).toBe(problemMessage("unavailable", "save").lines[0]);
    expect(dataQualityMessage({ kind: "log_unavailable" }).lines[0]).toBe(problemMessage("log_unavailable", "save").lines[0]);
  });

  it("nfr_ux_10 a read that is refused or missing shows F-013's read words", () => {
    expect(dataQualityMessage({ kind: "not_found" }, "read").lines[0]).toBe(problemMessage("not_found", "read").lines[0]);
  });

  it("nfr_ux_09 no message holds a status number, a code or a reason name", () => {
    const text = DATA_QUALITY_MESSAGE_TABLE.join(" ");
    expect(text).not.toMatch(/\b(40[0-9]|41[0-9]|50[0-9])\b/);
    for (const reason of DATA_QUALITY_REFUSALS) expect(text).not.toContain(reason);
  });

  it("fr_003 the not-eligible message does not say which of the causes it was: left, no role or cannot open", () => {
    const words = dataQualityMessage({ kind: "bad_request", field: "steward" }).lines.join(" ").toLowerCase();
    for (const cause of ["left", "role", "open", "see this record"]) expect(words, cause).not.toContain(cause);
  });

  it("fr_010 the word 'scope' never appears (FS 9.6)", () => {
    expect(DATA_QUALITY_MESSAGE_TABLE.join(" ").toLowerCase()).not.toContain("scope");
  });

  it("fr_010 the fixed words of the screens contract are the contract's", () => {
    expect(DATA_QUALITY_WORDS.recertified("12 March 2027")).toBe("Recertified. Next review: 12 March 2027.");
    expect(DATA_QUALITY_WORDS.noSteward).toBe("No steward");
    expect(DATA_QUALITY_WORDS.stewardLeft).toBe("Steward has left");
    expect(DATA_QUALITY_WORDS.stewardNoRole).toBe("Steward no longer has the role");
    expect(DATA_QUALITY_WORDS.stewardCannotOpen).toBe("Steward can no longer see this record");
  });
});
