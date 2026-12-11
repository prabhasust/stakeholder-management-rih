// F-024 T023 (FR-001, FR-003, FR-004, FR-007, FR-008, NFR-DAT-06; data-model §6 and §7): the checks an upload passes
// before anything is stored, and the order they run in. Each refusal names the reason and the field the caller sees.
import { describe, expect, it } from "vitest";
import { checkUpload, type UploadRequest } from "../../services/bff/src/documents/upload-checks";
import type { DocumentSettings } from "../../services/bff/src/documents/document-settings";

const settings: DocumentSettings = {
  types: [{ code: "formal-letter", name: "Formal letter", active: true }, { code: "old-note", name: "Old note", active: false }],
  fileTypes: [
    { extension: "docx", name: "Word", active: true, editInMicrosoft365: true },
    { extension: "pdf", name: "PDF", active: true, editInMicrosoft365: false },
    { extension: "html", name: "Web page", active: true, editInMicrosoft365: false },
  ],
  mappings: [{ parentTable: "interaction", retentionLabelName: "Synthetic 7 years" }],
};
const topics = [{ id: "t-1", active: true }, { id: "t-2", active: false }];

const good = (): UploadRequest => ({
  size: 1000, fileName: "letter.docx", title: "A letter", documentType: "formal-letter", documentDate: "2026-12-01",
  topicIds: ["t-1"], parentKind: "interaction",
});
const run = (changes: Partial<UploadRequest> = {}, given: DocumentSettings | null = settings) => checkUpload({ ...good(), ...changes }, given, topics);

describe("fr_001 an upload that passes every check", () => {
  it("is accepted, with the retention label of its parent kind", () => {
    expect(run()).toEqual({ ok: true, retentionLabelName: "Synthetic 7 years" });
  });
});

describe("fr_004 size and required fields come first", () => {
  it.each([[0, "file_empty"], [1, undefined], [4_194_304, undefined], [4_194_305, "file_too_large"]])("size %s", (size, reason) => {
    const result = run({ size });
    if (reason) expect(result).toMatchObject({ ok: false, reason, field: "content" });
    else expect(result.ok).toBe(true);
  });

  it.each(["title", "documentType", "documentDate", "fileName"] as const)("a missing %s is required_missing on that field", (field) => {
    expect(run({ [field]: "" })).toMatchObject({ ok: false, reason: field === "fileName" ? "file_name_refused" : "required_missing", field });
  });

  it.each(["a/b.docx", "a\\b.docx", "a:b.docx", "a*b.docx", "a?b.docx", "a\"b.docx", "a<b.docx", "a>b.docx", "a|b.docx"])("the name %s is file_name_refused", (fileName) => {
    expect(run({ fileName })).toMatchObject({ ok: false, reason: "file_name_refused", field: "fileName" });
  });

  it("a name over 120 characters is file_name_refused", () => {
    expect(run({ fileName: `${"a".repeat(117)}.pdf` })).toMatchObject({ ok: false, reason: "file_name_refused" });
  });

  it("a bad size is reported before a missing title, and with no settings read needed", () => {
    expect(run({ size: 0, title: "" }, null)).toMatchObject({ reason: "file_empty" });
  });
});

describe("nfr_dat_06 no settings: nothing else is checked", () => {
  it("refuses with no_document_settings even when a list check would also fail", () => {
    expect(run({ documentType: "not-a-type", fileName: "x.exe" }, null)).toMatchObject({ ok: false, reason: "no_document_settings", field: "documentType" });
  });
});

describe("fr_007 the lists", () => {
  it("an extension off the allowed list is file_type_not_allowed", () => {
    expect(run({ fileName: "x.exe" })).toMatchObject({ ok: false, reason: "file_type_not_allowed", field: "fileName" });
    expect(run({ fileName: "noextension" })).toMatchObject({ ok: false, reason: "file_type_not_allowed" });
  });

  it("the extension is compared in lower case", () => {
    expect(run({ fileName: "LETTER.DOCX" }).ok).toBe(true);
  });

  it.each(["html", "htm", "xhtml", "svg", "js", "mjs", "xml", "xsl", "swf", "hta"])("%s is refused whatever the setting says", (extension) => {
    const open = { ...settings, fileTypes: [...settings.fileTypes, { extension, name: "x", active: true, editInMicrosoft365: false }] };
    expect(run({ fileName: `page.${extension}` }, open)).toMatchObject({ ok: false, reason: "file_type_not_allowed" });
  });

  it("an inactive file type is not allowed for a new upload", () => {
    const retired = { ...settings, fileTypes: settings.fileTypes.map((t) => (t.extension === "pdf" ? { ...t, active: false } : t)) };
    expect(run({ fileName: "a.pdf" }, retired)).toMatchObject({ ok: false, reason: "file_type_not_allowed" });
  });

  it("a type not on the list is not_on_list; a retired type is retired_value", () => {
    expect(run({ documentType: "memo" })).toMatchObject({ ok: false, reason: "not_on_list", field: "documentType" });
    expect(run({ documentType: "old-note" })).toMatchObject({ ok: false, reason: "retired_value", field: "documentType" });
  });

  it("a topic not known is not_on_list; a retired topic is retired_value", () => {
    expect(run({ topicIds: ["t-9"] })).toMatchObject({ ok: false, reason: "not_on_list", field: "topics" });
    expect(run({ topicIds: ["t-1", "t-2"] })).toMatchObject({ ok: false, reason: "retired_value", field: "topics" });
  });

  it("a parent kind with no retention mapping is no_retention_label", () => {
    expect(run({ parentKind: "risk" })).toMatchObject({ ok: false, reason: "no_retention_label", field: "parentTable" });
  });
});
