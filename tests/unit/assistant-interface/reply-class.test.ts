// T019 (F-029; FR-007, NFR-INT-08, NFR-INT-13, NFR-RF-01, FS-ACC-04; data-model section 4): the reply class, RCL-01 to RCL-09.
// `classOfReply` is pure and only raises a class. The expected class of each case is the one the generator wrote in
// `generated/con18-class-cases.json` (SYN-KEY-04), never what the code gives. Cases the file does not hold (a name in a
// title only; a missing or unknown class, scope, sensitivity or type; a name list that could not be read) are written here
// from the rules themselves. Written before `reply-class.ts` exists: it fails until T020. Synthetic data only.
//   T-CLS-01 each rule, and each way to fail closed        T-NAME-03 a name in the text or in a title
//   T-NAME-05 (reply half) a name list that could not be read gives `restricted`
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classOfReply, type NameList, type SourceFacts } from "../../../services/bff/src/assistant-interface/reply-class";

interface ClassCase {
  caseId: string;
  cause: string;
  expectedClass: string;
  table: string | null;
  scope: string;
  sensitivity: string;
  title: string;
  answerText?: string;
  personName?: string;
}

const CASES = JSON.parse(readFileSync("data/synthetic/generated/con18-class-cases.json", "utf8")) as ClassCase[];

/**
 * The facts the source check reads for a case: a record of its table. The pack's documents are records of the `document` table,
 * and the source check gives them as `kind: "record", table: "document"` (observed in the Ask pane's reply); a file read straight
 * from the documents store is the other shape, `kind: "document"` with no table, and is tested on its own below.
 */
function factsOf(item: ClassCase): SourceFacts {
  return { kind: "record", ...(item.table === null ? {} : { table: item.table }), scope: item.scope, sensitivity: item.sensitivity, title: item.title };
}

const NO_ONE: NameList = { kind: "names", names: [] };
const cleanCase = () => CASES.find((item) => item.cause === "clean")!;
const reply = (sources: SourceFacts[], names: NameList = NO_ONE, answerText = "A synthetic answer.") => ({ answerText, sources, names });

describe("T-CLS-01 [FR-007] classOfReply over every case of con18-class-cases.json", () => {
  it("the file holds the cases of every rule: a clean one, each record type of RCL-03 to RCL-07, a ring-fenced scope, restricted and a name", () => {
    expect(CASES.length).toBeGreaterThanOrEqual(18);
    const causes = new Set(CASES.map((item) => item.cause));
    for (const cause of ["clean", "RCL-01-sensitive", "RCL-01-restricted", "RCL-02", "RCL-03", "RCL-04", "RCL-05", "RCL-06", "RCL-07", "RCL-08"]) {
      expect(causes.has(cause), cause).toBe(true);
    }
  });

  it("gives each case the class the generator expects, and counts the cases it ran (fails at zero)", () => {
    let casesRun = 0;
    const wrong: string[] = [];
    for (const item of CASES) {
      const names: NameList = { kind: "names", names: item.personName ? [item.personName] : [] };
      const actual = classOfReply(reply([factsOf(item)], names, item.answerText));
      casesRun += 1;
      if (actual !== item.expectedClass) wrong.push(`${item.caseId} (${item.cause}): expected ${item.expectedClass}, got ${actual}`);
    }
    expect(casesRun, "the test ran no case").toBe(CASES.length);
    expect(casesRun).toBeGreaterThan(0);
    expect(wrong).toEqual([]);
  });

  it("a file read from the documents store (kind document, no table) is judged by its own labels alone (RCL-06)", () => {
    const file: SourceFacts = { kind: "document", scope: "network", sensitivity: "general", title: "Synthetic file" };
    expect(classOfReply(reply([file]))).toBe("general");
    expect(classOfReply(reply([{ ...file, sensitivity: "sensitive" }]))).toBe("sensitive");
    expect(classOfReply(reply([{ ...file, scope: "retail-facing" }]))).toBe("restricted");
  });

  it("a clean case is general or sensitive, never more", () => {
    expect(["general", "sensitive"]).toContain(classOfReply(reply([factsOf(cleanCase())])));
  });
});

describe("T-CLS-01 RCL-09 a class, scope, sensitivity or type that is missing or unknown fails closed to restricted", () => {
  const clean = () => factsOf(cleanCase());

  it.each([
    ["a missing sensitivity", { sensitivity: undefined }],
    ["an unknown sensitivity", { sensitivity: "top-secret" }],
    ["a missing scope", { scope: undefined }],
    ["an unknown scope", { scope: "nowhere" }],
    ["a missing table on a record", { table: undefined }],
    ["an unknown table", { table: "not-a-table" }],
    ["a missing kind", { kind: undefined }],
    ["an unknown kind", { kind: "spreadsheet" }],
  ])("%s on one source gives restricted, even beside a clean source", (_name, change) => {
    const broken: SourceFacts = { ...clean(), ...change };
    expect(classOfReply(reply([broken]))).toBe("restricted");
    expect(classOfReply(reply([clean(), broken]))).toBe("restricted");
  });

  it("a name list that could not be read gives restricted for an otherwise clean reply (T-NAME-05, reply half)", () => {
    expect(classOfReply(reply([clean()], { kind: "unavailable" }))).toBe("restricted");
  });

  it("a reply with no source facts at all gives restricted: nothing was read to judge it by", () => {
    expect(classOfReply(reply([]))).toBe("restricted");
  });
});

describe("T-NAME-03 RCL-08 a name of a person the user may open, in the answer text or in a title", () => {
  const person = CASES.find((item) => item.personName !== undefined)!.personName!;
  const names: NameList = { kind: "names", names: [person] };

  it("a name in the answer text only raises a clean reply to general-personal", () => {
    expect(classOfReply(reply([factsOf(cleanCase())], names, `It was discussed with ${person}.`))).toBe("general-personal");
  });

  it("a name in a source title only raises a clean reply to general-personal", () => {
    const titled: SourceFacts = { ...factsOf(cleanCase()), title: `Meeting with ${person.toUpperCase()}` };
    expect(classOfReply(reply([titled], names, "A synthetic answer with no name."))).toBe("general-personal");
  });

  it("a name in the title of any one of several sources counts", () => {
    const titled: SourceFacts = { ...factsOf(cleanCase()), title: `Note for ${person.toLowerCase()}` };
    expect(classOfReply(reply([factsOf(cleanCase()), titled], names))).toBe("general-personal");
  });

  it("no name in the text or titles leaves the class alone", () => {
    expect(["general", "sensitive"]).toContain(classOfReply(reply([factsOf(cleanCase())], names, "A synthetic answer with no name.")));
  });

  it("a name never lowers a class: opinion and restricted stay as they are", () => {
    const opinion = CASES.find((item) => item.cause === "RCL-04")!;
    const restricted = CASES.find((item) => item.cause === "RCL-02")!;
    expect(classOfReply(reply([factsOf(opinion)], names, `It was discussed with ${person}.`))).toBe("opinion");
    expect(classOfReply(reply([factsOf(restricted)], names, `It was discussed with ${person}.`))).toBe("restricted");
  });
});
