// F-024 T076 (FR-008, SC-006, FS-REG-08, FS-DM-06, BRU-009; data-model §6): the rules a new document setting value
// must pass before the hub administrator's change is written (`setting_invalid` otherwise).
// - The value has the shape of its key in contracts/document-settings.schema.json.
// - A type code or a file extension is never removed, only retired (`active: false`); codes and extensions are unique.
// - `editInMicrosoft365` is true only for docx, xlsx and pptx.
// - An extension on the fixed deny-list is refused whatever its flags.
// - Every retention label named is on F-008's retention list.
// - A key outside the three names is refused on the key itself.
import { describe, expect, it } from "vitest";
import {
  DENIED_EXTENSIONS, isDocumentSettingKey, settingValueProblem,
} from "../../services/bff/src/documents/document-settings";

const RETENTION_LIST = ["placeholder-retention-a"];

const storedTypes = { types: [{ code: "formal-letter", name: "Formal letter", active: true }, { code: "briefing-note", name: "Briefing note", active: true }] };
const storedFileTypes = { fileTypes: [{ extension: "docx", name: "Word", active: true, editInMicrosoft365: true }, { extension: "pdf", name: "PDF", active: true, editInMicrosoft365: false }] };
const storedMapping = { mappings: [{ parentTable: "interaction", retentionLabelName: "placeholder-retention-a" }] };

const typesProblem = (value: unknown, stored: unknown = storedTypes) => settingValueProblem("documents.types", value, stored, RETENTION_LIST);
const fileTypesProblem = (value: unknown, stored: unknown = storedFileTypes) => settingValueProblem("documents.allowedFileTypes", value, stored, RETENTION_LIST);
const mappingProblem = (value: unknown, stored: unknown = storedMapping) => settingValueProblem("documents.retentionMapping", value, stored, RETENTION_LIST);

describe("fr_008 the setting key", () => {
  it("accepts exactly the three document setting names", () => {
    expect(["documents.types", "documents.allowedFileTypes", "documents.retentionMapping"].every(isDocumentSettingKey)).toBe(true);
    for (const other of ["documents.other", "documents", "risks.matrix", "", "DOCUMENTS.TYPES"]) expect(isDocumentSettingKey(other), other).toBe(false);
  });
});

describe("fr_008 document types", () => {
  it("accepts the stored list with a type added, and with a type retired", () => {
    expect(typesProblem({ types: [...storedTypes.types, { code: "meeting-notes", name: "Meeting notes", active: true }] })).toBeUndefined();
    expect(typesProblem({ types: [storedTypes.types[0], { ...storedTypes.types[1], active: false }] })).toBeUndefined();
  });

  it("accepts any good list when there is no row yet", () => {
    const onlyOne = { types: [{ code: "formal-letter", name: "Formal letter", active: true }] };
    expect(settingValueProblem("documents.types", onlyOne, undefined, RETENTION_LIST)).toBeUndefined();
  });

  it("refuses a removed code, and names it", () => {
    expect(typesProblem({ types: [storedTypes.types[0]] })).toContain("briefing-note");
  });

  it("refuses a code given twice", () => {
    expect(typesProblem({ types: [...storedTypes.types, { code: "formal-letter", name: "Letter again", active: false }] })).toContain("formal-letter");
  });

  it("refuses a value that is not the schema's shape", () => {
    expect(typesProblem({ types: [] })).toBeDefined();
    expect(typesProblem({ types: storedTypes.types, extra: true })).toBeDefined();
    expect(typesProblem({ types: [{ code: "Formal Letter", name: "x", active: true }] })).toBeDefined();
    expect(typesProblem({ types: [{ code: "formal-letter", name: "", active: true }] })).toBeDefined();
    expect(typesProblem({ types: [{ code: "formal-letter", name: "Formal letter" }] })).toBeDefined();
    expect(typesProblem("formal-letter")).toBeDefined();
    expect(typesProblem(null)).toBeDefined();
  });
});

describe("fr_008 allowed file types", () => {
  it("accepts an added extension and a retired one", () => {
    expect(fileTypesProblem({ fileTypes: [...storedFileTypes.fileTypes, { extension: "txt", name: "Text", active: true, editInMicrosoft365: false }] })).toBeUndefined();
    expect(fileTypesProblem({ fileTypes: [storedFileTypes.fileTypes[0], { ...storedFileTypes.fileTypes[1], active: false }] })).toBeUndefined();
  });

  it("refuses a removed extension and a repeated one", () => {
    expect(fileTypesProblem({ fileTypes: [storedFileTypes.fileTypes[0]] })).toContain("pdf");
    expect(fileTypesProblem({ fileTypes: [...storedFileTypes.fileTypes, { extension: "pdf", name: "PDF again", active: true, editInMicrosoft365: false }] })).toContain("pdf");
  });

  it("allows editInMicrosoft365 only for docx, xlsx and pptx", () => {
    for (const extension of ["docx", "xlsx", "pptx"]) {
      expect(fileTypesProblem({ fileTypes: [...storedFileTypes.fileTypes.filter((t) => t.extension !== extension), { extension, name: extension, active: true, editInMicrosoft365: true }] }), extension).toBeUndefined();
    }
    expect(fileTypesProblem({ fileTypes: [storedFileTypes.fileTypes[0], { ...storedFileTypes.fileTypes[1], editInMicrosoft365: true }] })).toContain("pdf");
  });

  it.each(DENIED_EXTENSIONS.map((extension) => [extension]))("refuses the deny-listed %s whatever its flags", (extension) => {
    for (const active of [true, false]) {
      const value = { fileTypes: [...storedFileTypes.fileTypes, { extension, name: "Not allowed", active, editInMicrosoft365: false }] };
      expect(fileTypesProblem(value), `${extension} active ${active}`).toContain(extension);
    }
  });

  it("checks the deny-list for ten names", () => {
    expect([...DENIED_EXTENSIONS].sort()).toEqual(["hta", "htm", "html", "js", "mjs", "svg", "swf", "xhtml", "xml", "xsl"]);
  });
});

describe("fr_008 retention mapping", () => {
  it("accepts labels on F-008's list, and a kind taken out of the mapping", () => {
    expect(mappingProblem({ mappings: [...storedMapping.mappings, { parentTable: "risk", retentionLabelName: "placeholder-retention-a" }] })).toBeUndefined();
    expect(mappingProblem({ mappings: [] })).toBeUndefined();
  });

  it("refuses a label that is not on F-008's retention list, and names it", () => {
    expect(mappingProblem({ mappings: [{ parentTable: "interaction", retentionLabelName: "Made-up label" }] })).toContain("Made-up label");
  });

  it("refuses a kind given twice and a kind that is not a record kind", () => {
    expect(mappingProblem({ mappings: [...storedMapping.mappings, { ...storedMapping.mappings[0] }] })).toContain("interaction");
    expect(mappingProblem({ mappings: [{ parentTable: "document", retentionLabelName: "placeholder-retention-a" }] })).toBeDefined();
  });

  it("refuses every label when F-008's list is empty", () => {
    expect(settingValueProblem("documents.retentionMapping", storedMapping, storedMapping, [])).toContain("placeholder-retention-a");
  });
});
