// F-024 T025 (FR-024, NFR-002; data-model §7; contracts/document-screens-ui.md M-03 to M-24, M-27): each refusal reason
// maps to one problem type, the `field` at fault and the exact words of its message. F-024 adds no problem type.
// M-26 is the words of a successful `already_stored` reply and M-01, M-02, M-25 belong to the web app, so none is a refusal here.
import { describe, expect, it } from "vitest";
import { DOCUMENT_REFUSALS, problemOfDocumentRefusal } from "../../services/bff/src/api/document-problems";

const FILE_NAME_WORDS = "The file name has a character the document store doesn't allow (/ \\ : * ? \" < > |). Rename the file and try again.";

// reason, problem kind, field, detail  (copied from the message table, not worked out from the code)
const FIXED: Array<[string, string, string | undefined, string]> = [
  ["file_empty", "bad_request", "content", "This file is empty. Choose a file that has content."],
  ["file_too_large", "bad_request", "content", "This file is bigger than 4 MB. Choose a smaller file."],
  ["file_type_not_allowed", "bad_request", "fileName", "The hub doesn't accept this type of file. Allowed types are listed under the file box."],
  ["file_name_refused", "bad_request", "fileName", FILE_NAME_WORDS],
  ["no_retention_label", "bad_request", "parentTable", "No retention label is set for this kind of record, so the hub can't store the document. The hub administrator can set one."],
  ["no_document_settings", "bad_request", "documentType", "Document types aren't set up yet, so the hub can't store documents. The hub administrator can set them up."],
  ["record_not_found", "bad_request", "recordId", "That record can't be found. It may have been removed, or you may not have access."],
  ["different_access_level", "bad_request", "recordId", "A document can only be linked to records with the same access level as the record it is stored with."],
  ["wrong_side_role", "bad_request", "roleId", "That role is for the other kind of person. Choose a role for this person."],
  ["already_linked", "bad_request", "recordId", "This document is already linked there."],
  ["parent_link_cannot_end", "bad_request", "linkId", "This is the record the document is stored with. That link stays while the document exists."],
  ["responsible_cannot_hold", "bad_request", "responsiblePerson", "That person can't be responsible for this document. Choose someone who can open and update it."],
  ["document_removed", "bad_request", "state", "This document is archived, so it can't be changed."],
  ["document_removed_upload", "bad_request", "state", "This file was uploaded before and the document is now archived, so it can't be uploaded again."],
  ["document_moving", "bad_request", "state", "This document is being moved. Try again in a few minutes."],
  ["label_already_applied", "bad_request", "labelState", "The labels are already applied."],
  ["store_unavailable", "unavailable", undefined, "The document was not stored. The document store isn't available right now. Try again later."],
  ["record_not_saved", "unavailable", undefined, "The upload didn't finish. Try again; the hub won't store the file twice."],
];

describe("fr_024 refusal reason to problem", () => {
  it.each(FIXED)("%s is %s on %s with its exact words", (reason, kind, field, detail) => {
    const problem = problemOfDocumentRefusal(reason as never);
    expect(problem.kind).toBe(kind);
    expect(problem.field).toBe(field);
    expect(problem.detail).toBe(detail);
  });

  it("uses the field the door names for a reason whose field varies", () => {
    expect(problemOfDocumentRefusal("record_not_found", { field: "personId" }).field).toBe("personId");
    expect(problemOfDocumentRefusal("different_access_level", { field: "personId" }).field).toBe("personId");
    expect(problemOfDocumentRefusal("already_linked", { field: "personId" }).field).toBe("personId");
  });

  it("puts the plain field name into M-07, M-08 and M-09", () => {
    expect(problemOfDocumentRefusal("required_missing", { field: "documentDate" })).toEqual({ kind: "bad_request", field: "documentDate", detail: "Fill in document date." });
    expect(problemOfDocumentRefusal("not_on_list", { field: "documentType" })).toEqual({ kind: "bad_request", field: "documentType", detail: "Choose a document type from the list." });
    expect(problemOfDocumentRefusal("retired_value", { field: "topics" })).toEqual({ kind: "bad_request", field: "topics", detail: "That topic is no longer in use. Choose another." });
  });

  it("gives a setting refusal the key or value and the reason it names (M-21)", () => {
    expect(problemOfDocumentRefusal("setting_invalid", { field: "value", settingDetail: "svg is never allowed" }))
      .toEqual({ kind: "bad_request", field: "value", detail: "That setting isn't valid: svg is never allowed. Nothing was changed." });
    expect(problemOfDocumentRefusal("setting_invalid", { field: "key", settingDetail: "unknown key" }).field).toBe("key");
  });

  it("answers file_missing as a 404 on `file`, naming the responsible person (M-22)", () => {
    expect(problemOfDocumentRefusal("file_missing", { responsibleName: "Alex Example" })).toEqual({
      kind: "not_found", field: "file",
      detail: "This file can't be found. It may have been removed from the document store. Ask the responsible person, Alex Example.",
    });
  });

  it("answers not_on_this_document as the one 404, with no field and no detail", () => {
    expect(problemOfDocumentRefusal("not_on_this_document")).toEqual({ kind: "not_found" });
  });

  it("lists every reason once, and adds no problem type", () => {
    expect(new Set(DOCUMENT_REFUSALS).size).toBe(DOCUMENT_REFUSALS.length);
    const kinds = new Set(DOCUMENT_REFUSALS.map((reason) => problemOfDocumentRefusal(reason, { field: "x", settingDetail: "x", responsibleName: "x" }).kind));
    expect([...kinds].sort()).toEqual(["bad_request", "not_found", "unavailable"]);
  });

  it("falls back to the field's own name when it has no plain-word entry", () => {
    expect(problemOfDocumentRefusal("required_missing", { field: "odd field" }).detail).toBe("Fill in odd field.");
  });
});
