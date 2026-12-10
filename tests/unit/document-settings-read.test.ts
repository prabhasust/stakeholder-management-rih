// F-024 T023 (FR-008, NFR-DAT-06): the three document settings are taken from the request's one settings read (T091,
// NFR-PERF-02) and understood only when every row is present and well formed. No row, or a value that cannot be read, is "no settings" (fail closed; uploads are
// refused with no_document_settings).
import { describe, expect, it } from "vitest";
import { DOCUMENT_SETTING_KEYS, parseDocumentSettings, readDocumentSettings } from "../../services/bff/src/documents/document-settings";

const types = JSON.stringify({ types: [{ code: "formal-letter", name: "Formal letter", active: true }] });
const fileTypes = JSON.stringify({ fileTypes: [{ extension: "docx", name: "Word", active: true, editInMicrosoft365: true }] });
const mapping = JSON.stringify({ mappings: [{ parentTable: "interaction", retentionLabelName: "Synthetic 7 years" }] });
const rows = (values: Array<[string, string]>) => values.map(([key, value]) => ({ key, value }));
const allThree = rows([["documents.types", types], ["documents.allowedFileTypes", fileTypes], ["documents.retentionMapping", mapping]]);
const textOfKey = (key: string): string | undefined => allThree.find((row) => row.key === key)?.value;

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

  // NFR-PERF-02: every door already reads the settings once for the access settings; the three keys come from that read.
  it("takes the three keys from the request's one settings read, with no store call of its own", async () => {
    const asked: string[] = [];
    const reader = {
      readSettingText: async (key: string) => { asked.push(key); return { ok: true as const, value: textOfKey(key) }; },
      listIn: async () => { throw new Error("the settings are read once per request, not again by key"); },
    };
    const result = await readDocumentSettings(reader as never);
    expect(asked).toEqual([...DOCUMENT_SETTING_KEYS]);
    expect(result).toMatchObject({ ok: true, value: { types: [{ code: "formal-letter" }] } });
  });

  it("gives null when one of the three rows is missing", async () => {
    const reader = { readSettingText: async (key: string) => ({ ok: true as const, value: key === "documents.types" ? undefined : textOfKey(key) }) };
    expect(await readDocumentSettings(reader as never)).toEqual({ ok: true, value: null });
  });

  it("reports a failed store read as a failure, not as no settings", async () => {
    const failure = { ok: false as const, failure: { ok: false, error: { code: "unavailable" } } };
    const reader = { readSettingText: async () => failure };
    expect(await readDocumentSettings(reader as never)).toBe(failure);
  });
});
