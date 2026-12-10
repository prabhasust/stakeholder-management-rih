// F-024 T023 (FR-008, NFR-DAT-06): the three document settings are read in one `whereIn` and understood only when every
// row is present and well formed. No row, or a value that cannot be read, is "no settings" (fail closed; uploads are
// refused with no_document_settings).
import { describe, expect, it } from "vitest";
import { DOCUMENT_SETTING_KEYS, parseDocumentSettings, readDocumentSettings } from "../../services/bff/src/documents/document-settings";

const types = JSON.stringify({ types: [{ code: "formal-letter", name: "Formal letter", active: true }] });
const fileTypes = JSON.stringify({ fileTypes: [{ extension: "docx", name: "Word", active: true, editInMicrosoft365: true }] });
const mapping = JSON.stringify({ mappings: [{ parentTable: "interaction", retentionLabelName: "Synthetic 7 years" }] });
const rows = (values: Array<[string, string]>) => values.map(([key, value]) => ({ key, value }));
const allThree = rows([["documents.types", types], ["documents.allowedFileTypes", fileTypes], ["documents.retentionMapping", mapping]]);

describe("fr_008 reading the document settings", () => {
  it("names exactly three keys", () => {
    expect([...DOCUMENT_SETTING_KEYS]).toEqual(["documents.types", "documents.allowedFileTypes", "documents.retentionMapping"]);
  });

  it("understands three good rows", () => {
    expect(parseDocumentSettings(allThree)).toEqual({
      types: [{ code: "formal-letter", name: "Formal letter", active: true }],
      fileTypes: [{ extension: "docx", name: "Word", active: true, editInMicrosoft365: true }],
      mappings: [{ parentTable: "interaction", retentionLabelName: "Synthetic 7 years" }],
    });
  });

  it("gives null for no rows, one missing row, and a value that is not JSON or not the shape", () => {
    expect(parseDocumentSettings([])).toBeNull();
    expect(parseDocumentSettings(allThree.slice(0, 2))).toBeNull();
    expect(parseDocumentSettings(rows([["documents.types", "{not json"], ["documents.allowedFileTypes", fileTypes], ["documents.retentionMapping", mapping]]))).toBeNull();
    expect(parseDocumentSettings(rows([["documents.types", "{\"types\":[]}"], ["documents.allowedFileTypes", fileTypes], ["documents.retentionMapping", mapping]]))).toBeNull();
  });

  it("gives null when a file type is on the fixed deny-list, whatever the row says", () => {
    const bad = JSON.stringify({ fileTypes: [{ extension: "svg", name: "Picture", active: true, editInMicrosoft365: false }] });
    expect(parseDocumentSettings(rows([["documents.types", types], ["documents.allowedFileTypes", bad], ["documents.retentionMapping", mapping]]))).toBeNull();
  });

  it("asks the store once, for the three keys in one whereIn", async () => {
    const calls: unknown[][] = [];
    const reader = { listIn: async (...args: unknown[]) => { calls.push(args); return { ok: true as const, value: allThree }; } };
    const result = await readDocumentSettings(reader as never);
    expect(calls).toHaveLength(1);
    expect(calls[0].slice(0, 3)).toEqual(["setting", "key", [...DOCUMENT_SETTING_KEYS]]);
    expect(result).toMatchObject({ ok: true, value: { types: [{ code: "formal-letter" }] } });
  });

  it("reports a failed store read as a failure, not as no settings", async () => {
    const failure = { ok: false as const, failure: { ok: false, error: { code: "unavailable" } } };
    const reader = { listIn: async () => failure };
    expect(await readDocumentSettings(reader as never)).toBe(failure);
  });
});
