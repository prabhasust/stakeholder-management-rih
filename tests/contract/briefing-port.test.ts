// T003 (T-CTR-03; CR-F030-01; FR-010, FR-016, FR-023, FR-028, NFR-AI-10, FS-AIG-03, NFR-INT-06): the contract part of the
// new CON-11 operation `proposeBriefingLines`. Written before T004, so each test fails against the files as they are:
//   (a) the port lists five operations, and the request and reply values fit data-model.md section 10;
//   (b) the vendor contract names the two events and checks a sample of each;
//   (c) the assistant seed schema accepts an optional `briefingLines[]` block whose citations are `table:id`.
// What a schema cannot say (a reply citing a source the hub did not offer) is tested where it is decided: the mock (T015, T016)
// and the BFF (T018).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { ASSISTANT_OPERATIONS } from "../../connectors/assistant/port";

const F19 = "specs/019-assistant-connector-and-ai/contracts";
const BRIEFING_SCHEMA = `${F19}/assistant-briefing-lines.schema.json`;
const VENDOR_CONTRACT = `${F19}/assistant-copilot-studio.openapi.yaml`;
const PORT_DOCUMENT = `${F19}/assistant-port.md`;
const SEED_SCHEMA = `${F19}/assistant-seed.schema.json`;

type Json = Record<string, unknown>;

const readJson = (path: string): Json => JSON.parse(readFileSync(path, "utf8")) as Json;

/** A checker for one `$defs` entry of a schema file; fails the test if the file or the entry is missing. */
function checkerFor(path: string, definition: string): (value: unknown) => string[] {
  const document = readJson(path);
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  ajv.addSchema(document);
  const validate = ajv.getSchema(`${String(document.$id)}#/$defs/${definition}`);
  if (!validate) throw new Error(`${path} has no $defs/${definition}`);
  return (value) => (validate(value) ? [] : (validate.errors ?? []).map((problem) => `${problem.instancePath || "/"} ${problem.message ?? "is invalid"}`));
}

const UUID_A = "5eed0002-0000-4000-8000-000000003001";
const UUID_B = "5eed0002-0000-4000-8000-000000003002";
const REQUEST_ID = "7d2f6f0e-3a58-4d8e-9a3e-0a54c5d5b001";

function sampleRequest(overrides: Json = {}): Json {
  return {
    requestIdentifier: REQUEST_ID,
    instructionsVersion: "1.0.0",
    subjectKind: "person",
    subjectId: UUID_A,
    timeFrame: "last-6-months",
    roleIds: [],
    candidateSources: [{ table: "interaction", id: UUID_B }],
    ...overrides,
  };
}

function sampleReply(overrides: Json = {}): Json {
  return { lines: [{ lineType: "relationship-summary", text: "A short line.", citations: [{ table: "interaction", id: UUID_B }] }], ...overrides };
}

describe("T-CTR-03 (a) the port of CON-11 has five operations (CR-F030-01)", () => {
  it("ASSISTANT_OPERATIONS is askQuestion, proposeCaptureFields, proposeBriefingLines, health, capabilities", () => {
    expect([...ASSISTANT_OPERATIONS]).toEqual(["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"]);
  });

  it("assistant-port.md is at 1.4.0 and describes the operation", () => {
    const text = readFileSync(PORT_DOCUMENT, "utf8");
    expect(text).toMatch(/1\.4\.0/);
    expect(text).toContain("proposeBriefingLines");
  });
});

describe("T-CTR-03 (a) the request value fits data-model section 10", () => {
  const check = () => checkerFor(BRIEFING_SCHEMA, "BriefingLinesRequestValue");

  it("accepts a person request, and a meeting request with invitees", () => {
    expect(check()(sampleRequest())).toEqual([]);
    expect(check()(sampleRequest({ subjectKind: "meeting", inviteeIds: [UUID_A, UUID_B] }))).toEqual([]);
  });

  it("refuses a property that is not declared, including any text field", () => {
    for (const planted of ["title", "name", "text", "subject", "body"]) {
      expect(check()(sampleRequest({ [planted]: "Planted wording" })), planted).not.toEqual([]);
    }
  });

  it("refuses more than 50 invitees, more than 400 candidate sources, and an empty candidate list", () => {
    const many = (count: number) => Array.from({ length: count }, (_, index) => `5eed0002-0000-4000-8000-${String(index).padStart(12, "0")}`);
    expect(check()(sampleRequest({ subjectKind: "meeting", inviteeIds: many(50) }))).toEqual([]);
    expect(check()(sampleRequest({ subjectKind: "meeting", inviteeIds: many(51) }))).not.toEqual([]);
    const candidates = (count: number) => many(count).map((id) => ({ table: "interaction", id }));
    expect(check()(sampleRequest({ candidateSources: candidates(400) }))).toEqual([]);
    expect(check()(sampleRequest({ candidateSources: candidates(401) }))).not.toEqual([]);
    expect(check()(sampleRequest({ candidateSources: [] }))).not.toEqual([]);
  });

  it("refuses an unknown subject kind, a role list of more than 20, and a source with an extra field", () => {
    expect(check()(sampleRequest({ subjectKind: "team" }))).not.toEqual([]);
    expect(check()(sampleRequest({ roleIds: Array.from({ length: 21 }, (_, index) => `5eed0003-0000-4000-8000-${String(index).padStart(12, "0")}`) }))).not.toEqual([]);
    expect(check()(sampleRequest({ candidateSources: [{ table: "interaction", id: UUID_B, title: "A title" }] }))).not.toEqual([]);
  });

  it("refuses invitees on a pack that is not about a meeting", () => {
    expect(check()(sampleRequest({ subjectKind: "person", inviteeIds: [UUID_A] }))).not.toEqual([]);
  });
});

describe("T-CTR-03 (a) the reply value fits data-model section 10", () => {
  const check = () => checkerFor(BRIEFING_SCHEMA, "BriefingLinesReplyValue");

  it("accepts up to 8 lines, and refuses a ninth", () => {
    const line = sampleReply().lines as unknown[];
    expect(check()(sampleReply({ lines: Array.from({ length: 8 }, () => line[0]) }))).toEqual([]);
    expect(check()(sampleReply({ lines: Array.from({ length: 9 }, () => line[0]) }))).not.toEqual([]);
  });

  it("refuses a line with no citation, more than 10 citations, text over 1,000 characters, or an unknown line type", () => {
    const citation = { table: "interaction", id: UUID_B };
    const line = (changes: Json) => ({ lineType: "insight", text: "A line.", citations: [citation], ...changes });
    expect(check()(sampleReply({ lines: [line({ citations: [] })] }))).not.toEqual([]);
    expect(check()(sampleReply({ lines: [line({ citations: Array.from({ length: 11 }, () => citation) })] }))).not.toEqual([]);
    expect(check()(sampleReply({ lines: [line({ text: "x".repeat(1001) })] }))).not.toEqual([]);
    expect(check()(sampleReply({ lines: [line({ lineType: "opinion" })] }))).not.toEqual([]);
    expect(check()(sampleReply({ lines: [line({ text: "x".repeat(1000) })] }))).toEqual([]);
  });

  it("refuses an undeclared property on the reply, on a line and on a citation", () => {
    expect(check()(sampleReply({ planted: 1 }))).not.toEqual([]);
    const citation = { table: "interaction", id: UUID_B };
    expect(check()(sampleReply({ lines: [{ lineType: "insight", text: "A line.", citations: [citation], planted: 1 }] }))).not.toEqual([]);
    expect(check()(sampleReply({ lines: [{ lineType: "insight", text: "A line.", citations: [{ ...citation, title: "A title" }] }] }))).not.toEqual([]);
  });
});

describe("T-CTR-03 (b) the vendor contract names the two events and checks a sample of each", () => {
  it("assistant-copilot-studio.openapi.yaml names srih.briefingLinesRequest and srih.briefingLines and the schema file", () => {
    const text = readFileSync(VENDOR_CONTRACT, "utf8");
    expect(text).toContain("srih.briefingLinesRequest");
    expect(text).toContain("srih.briefingLines");
    expect(text).toContain("assistant-briefing-lines.schema.json");
  });

  it("the schema file gives every property an x-data-class, so the connector can build its data-class map", () => {
    const document = readJson(BRIEFING_SCHEMA);
    const missing: string[] = [];
    const visit = (node: unknown, path: string): void => {
      if (Array.isArray(node)) return node.forEach((item, index) => visit(item, `${path}[${index}]`));
      if (typeof node !== "object" || node === null) return;
      const schema = node as Json;
      if (typeof schema.type === "string" && !["object", "array"].includes(schema.type) && !path.endsWith("not") && typeof schema["x-data-class"] !== "string") missing.push(path);
      Object.entries(schema).forEach(([key, inner]) => (["if", "then", "else", "not"].includes(key) ? undefined : visit(inner, `${path}.${key}`)));
    };
    visit(document, "$");
    expect(Object.keys((document.$defs ?? {}) as Json).sort()).toEqual(expect.arrayContaining(["BriefingLinesReplyValue", "BriefingLinesRequestValue"]));
    expect(missing).toEqual([]);
  });
});

describe("T-CTR-03 (c) the seed schema accepts an optional briefingLines block of table:id citations (FR-028)", () => {
  function checkEntries(entries: unknown): string[] {
    const schema = readJson(SEED_SCHEMA);
    const block = (schema.properties as Json).briefingLines;
    // Thrown, not returned: a missing block must fail every test here, including the ones that expect a refusal.
    if (!block) throw new Error("the seed schema has no briefingLines property");
    expect((schema.required as string[]) ?? []).not.toContain("briefingLines");
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile({ ...(block as Json), $defs: schema.$defs });
    return validate(entries) ? [] : (validate.errors ?? []).map((problem) => `${problem.instancePath || "/"} ${problem.message ?? "is invalid"}`);
  }

  const entry = (changes: Json = {}): Json => ({
    subjectKey: "BRF-PERSON-01", subjectKind: "person", subjectId: UUID_A, userAlias: "SEED-USER-001", timeFrame: "last-6-months", roleIds: [],
    lines: [{ lineType: "relationship-summary", text: "A short line.", citations: [`interaction:${UUID_B}`] }],
    ...changes,
  });

  it("accepts an entry whose citations are table:id", () => {
    expect(checkEntries([entry()])).toEqual([]);
  });

  it("refuses a citation that is not table:id, and an undeclared property on an entry", () => {
    const withCitation = (citation: string) => entry({ lines: [{ lineType: "insight", text: "A line.", citations: [citation] }] });
    for (const bad of ["interaction", `${UUID_B}`, "interaction:not-a-uuid", `Interaction:${UUID_B}`, `https://example.invalid/${UUID_B}`]) {
      expect(checkEntries([withCitation(bad)]), bad).not.toEqual([]);
    }
    expect(checkEntries([entry({ planted: true })])).not.toEqual([]);
  });
});
