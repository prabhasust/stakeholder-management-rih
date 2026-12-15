// F-024 T034 (FR-024, NFR-002, NFR-UX-09, NFR-UX-10; data-model §7; contracts/document-screens-ui.md M-01 to M-27): every
// reason the backend can give has its message; each says what happened and what to do next; none shows a code, the word
// "scope", a stack trace or an id.
import { describe, expect, it } from "vitest";
import { DOCUMENT_MESSAGE_REASONS, documentMessage, labelStateLook, sensitivityLook, documentTypeLook } from "./document-messages";

// The reasons of data-model §7 and the three success and retry outcomes, each with the words of the message table.
const EXPECTED: Record<string, string> = {
  stored: "Document uploaded and labelled.",
  stored_label_not_applied: "Stored, but the label was not applied. You can try the label again from the document page.",
  file_empty: "This file is empty. Choose a file that has content.",
  file_too_large: "This file is bigger than 4 MB. Choose a smaller file.",
  file_type_not_allowed: "The hub doesn't accept this type of file. Allowed types are listed under the file box.",
  file_name_refused: "The file name has a character the document store doesn't allow (/ \\ : * ? \" < > |). Rename the file and try again.",
  no_retention_label: "No retention label is set for this kind of record, so the hub can't store the document. The hub administrator can set one.",
  no_document_settings: "Document types aren't set up yet, so the hub can't store documents. The hub administrator can set them up.",
  record_not_found: "That record can't be found. It may have been removed, or you may not have access.",
  different_access_level: "A document can only be linked to records with the same access level as the record it is stored with.",
  wrong_side_role: "That role is for the other kind of person. Choose a role for this person.",
  already_linked: "This document is already linked there.",
  parent_link_cannot_end: "This is the record the document is stored with. That link stays while the document exists.",
  responsible_cannot_hold: "That person can't be responsible for this document. Choose someone who can open and update it.",
  document_removed: "This document is archived, so it can't be changed.",
  document_moving: "This document is being moved. Try again in a few minutes.",
  label_already_applied: "The labels are already applied.",
  store_unavailable: "The document was not stored. The document store isn't available right now. Try again later.",
  record_not_saved: "The upload didn't finish. Try again; the hub won't store the file twice.",
  label_retry_failed: "The label still wasn't applied. Try again later.",
  already_stored: "This file is already in the hub for this record. It was not uploaded again, and the type, date and topics you chose were not applied. Change them from the document page if you need to.",
  document_removed_upload: "This file was uploaded before and the document is now archived, so it can't be uploaded again.",
};

describe("fr_024 a message for every reason", () => {
  it("covers exactly the reasons listed", () => {
    expect([...DOCUMENT_MESSAGE_REASONS].sort()).toEqual([...Object.keys(EXPECTED), "required_missing", "not_on_list", "retired_value", "setting_invalid", "file_missing"].sort());
  });

  it.each(Object.entries(EXPECTED))("%s has its words", (reason, words) => {
    expect(documentMessage(reason as never)).toBe(words);
  });

  it("fills in the field name for M-07, M-08 and M-09", () => {
    expect(documentMessage("required_missing", { fieldName: "title" })).toBe("Fill in title.");
    expect(documentMessage("not_on_list", { fieldName: "document type" })).toBe("Choose a document type from the list.");
    expect(documentMessage("retired_value", { fieldName: "topic" })).toBe("That topic is no longer in use. Choose another.");
  });

  it("names the responsible person in M-22 and the reason in M-21", () => {
    expect(documentMessage("file_missing", { personName: "Alex Example" })).toBe("This file can't be found. It may have been removed from the document store. Ask the responsible person, Alex Example.");
    expect(documentMessage("setting_invalid", { detail: "svg is never allowed" })).toBe("That setting isn't valid: svg is never allowed. Nothing was changed.");
  });
});

describe("nfr_ux_09 plain words", () => {
  const all = DOCUMENT_MESSAGE_REASONS.map((reason) => documentMessage(reason, { fieldName: "title", personName: "Alex Example", detail: "a reason" }));

  it("never shows scope, a stack trace, a code or an id", () => {
    for (const words of all) {
      expect(words).not.toMatch(/scope/i);
      expect(words).not.toMatch(/\bat \S+\.(ts|js):\d+/);
      expect(words).not.toMatch(/\b[a-z]+_[a-z_]+\b/);
      expect(words).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-/i);
    }
  });

  it("says what to do next, or that nothing more is needed", () => {
    // A message that reports an outcome and asks nothing (stored, labels already applied, already linked) is allowed to be a statement.
    const statements = ["stored", "label_already_applied", "already_linked", "document_removed", "document_removed_upload", "parent_link_cannot_end", "different_access_level", "record_not_found", "file_missing"];
    for (const reason of DOCUMENT_MESSAGE_REASONS.filter((r) => !statements.includes(r))) {
      expect(documentMessage(reason, { fieldName: "title", detail: "a reason" }), reason).toMatch(/Choose|Change them|Fill in|Try|Rename|Ask|can set|Nothing was changed|set them up|You can|are listed under/i);
    }
  });
});

describe("fr_023 one icon-and-word mapping", () => {
  it("gives each sensitivity level its word, with the lock icon only above General", () => {
    expect(sensitivityLook("general")).toEqual({ word: "General", icon: undefined });
    expect(sensitivityLook("restricted")).toEqual({ word: "Ministerial – restricted", icon: "lock" });
  });

  it("gives the two label states an icon and a word", () => {
    expect(labelStateLook("applied").word).toBe("Labelled");
    expect(labelStateLook("not_applied")).toEqual({ word: "Label not applied", icon: "error" });
  });

  it("gives every document type the same icon and the name the settings give it, with (retired) when retired", () => {
    expect(documentTypeLook({ code: "formal-letter", name: "Formal letter", retired: false })).toEqual({ word: "Formal letter", icon: "briefings" });
    expect(documentTypeLook({ code: "old-note", name: "Old note", retired: true }).word).toBe("Old note (retired)");
  });
});
