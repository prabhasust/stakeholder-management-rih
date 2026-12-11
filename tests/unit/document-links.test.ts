// F-024 T069 (FR-009, FR-010, FR-012, FS-DM-01, FS-DM-04): the rules of a document's links, as pure functions over what
// the door has read as the user (`documents/document-links.ts`).
// - A record or a person links only with the same scope and the same sensitivity as the document.
// - The parent is never a link: linking it again is `already_linked`, and ending it is `parent_link_cannot_end`.
// - A link row ends only through its own document; another document's row is the one 404.
// - A role of the wrong side, or a retired role, is refused for a new link; a link that holds a retired role may still end.
import { describe, expect, it } from "vitest";
import {
  endPersonLinkRefusal, endRecordLinkRefusal, linkTableOf, personLinkRefusal, recordLinkRefusal,
} from "../../services/bff/src/documents/document-links";

const DOCUMENT = {
  id: "5eed000e-0000-4000-8000-000000000001", scope: "network", sensitivity: "general",
  parentTable: "srih_interaction", parentRecord: "5eed0003-0000-4000-8000-000000000001",
};
const RISK = { table: "srih_risk", recordId: "5eed0009-0000-4000-8000-000000000001", scope: "network", sensitivity: "general" };
const EXTERNAL = { personId: "5eed0002-0000-4000-8000-000000000001", scope: "network", sensitivity: "general", personType: "external" };
const STAKEHOLDER_ROLE = { id: "5eed0005-0000-4000-8000-000000000001", side: "stakeholder" as const, retired: false };
const CLIENT_ROLE = { id: "5eed0005-0000-4000-8000-000000000005", side: "client" as const, retired: false };

describe("a link to a further record (FR-009)", () => {
  it("fr_009 the same scope and sensitivity links", () => {
    expect(recordLinkRefusal(DOCUMENT, RISK, [])).toBeUndefined();
  });

  it("fr_009 another scope or another sensitivity is different_access_level, naming the record", () => {
    expect(recordLinkRefusal(DOCUMENT, { ...RISK, scope: "retail-facing" }, [])).toEqual({ reason: "different_access_level", field: "recordId" });
    expect(recordLinkRefusal(DOCUMENT, { ...RISK, sensitivity: "restricted" }, [])).toEqual({ reason: "different_access_level", field: "recordId" });
  });

  it("fr_012 the parent is already linked, and so is a record with an active link", () => {
    expect(recordLinkRefusal(DOCUMENT, { ...RISK, table: DOCUMENT.parentTable, recordId: DOCUMENT.parentRecord }, [])).toEqual({ reason: "already_linked", field: "recordId" });
    expect(recordLinkRefusal(DOCUMENT, RISK, [{ linkedTable: RISK.table, linkedRecord: RISK.recordId }])).toEqual({ reason: "already_linked", field: "recordId" });
  });

  it("fs_dm_01 a person is never a record link, and only the six further kinds are", () => {
    expect(linkTableOf("person")).toBeUndefined();
    expect(["organisation", "interaction", "commitment", "risk", "issue", "position"].map(linkTableOf))
      .toEqual(["account", "srih_interaction", "srih_commitment", "srih_risk", "srih_issue", "srih_position"]);
    expect(linkTableOf("contact")).toBeUndefined();
  });
});

describe("ending a record link (FR-009, FR-012)", () => {
  const link = { id: "5eed001a-0000-4000-8000-000000000001", document: DOCUMENT.id, active: true };

  it("fr_009 an active link of this document ends", () => {
    expect(endRecordLinkRefusal(DOCUMENT, link.id, link)).toBeUndefined();
  });

  it("fr_012 the parent's link cannot end", () => {
    expect(endRecordLinkRefusal(DOCUMENT, DOCUMENT.parentRecord, undefined)).toEqual({ reason: "parent_link_cannot_end", field: "linkId" });
  });

  it("fr_009 a link of another document, an ended link and no link are the one 404", () => {
    expect(endRecordLinkRefusal(DOCUMENT, link.id, { ...link, document: "5eed000e-0000-4000-8000-000000000002" })).toEqual({ reason: "not_on_this_document" });
    expect(endRecordLinkRefusal(DOCUMENT, link.id, { ...link, active: false })).toEqual({ reason: "not_on_this_document" });
    expect(endRecordLinkRefusal(DOCUMENT, link.id, undefined)).toEqual({ reason: "not_on_this_document" });
  });
});

describe("a link to a person (FR-010, FS-DM-04)", () => {
  it("fr_010 an external person in a stakeholder role, and an internal person in a client role, link", () => {
    expect(personLinkRefusal(DOCUMENT, EXTERNAL, STAKEHOLDER_ROLE, [])).toBeUndefined();
    expect(personLinkRefusal(DOCUMENT, { ...EXTERNAL, personType: "internal" }, CLIENT_ROLE, [])).toBeUndefined();
  });

  it("fs_dm_04 a role of the other side is wrong_side_role", () => {
    expect(personLinkRefusal(DOCUMENT, EXTERNAL, CLIENT_ROLE, [])).toEqual({ reason: "wrong_side_role", field: "roleId" });
    expect(personLinkRefusal(DOCUMENT, { ...EXTERNAL, personType: "internal" }, STAKEHOLDER_ROLE, [])).toEqual({ reason: "wrong_side_role", field: "roleId" });
  });

  it("fs_dm_05 a retired role is refused for a new link; an unknown role is not found", () => {
    expect(personLinkRefusal(DOCUMENT, EXTERNAL, { ...STAKEHOLDER_ROLE, retired: true }, [])).toEqual({ reason: "retired_value", field: "roleId" });
    expect(personLinkRefusal(DOCUMENT, EXTERNAL, undefined, [])).toEqual({ reason: "record_not_found", field: "roleId" });
  });

  it("fr_009 a person at another level is different_access_level, naming the person", () => {
    expect(personLinkRefusal(DOCUMENT, { ...EXTERNAL, sensitivity: "sensitive" }, STAKEHOLDER_ROLE, [])).toEqual({ reason: "different_access_level", field: "personId" });
  });

  it("fr_010 the same person in the same role again is already_linked", () => {
    expect(personLinkRefusal(DOCUMENT, EXTERNAL, STAKEHOLDER_ROLE, [{ person: EXTERNAL.personId, role: STAKEHOLDER_ROLE.id }]))
      .toEqual({ reason: "already_linked", field: "personId" });
  });
});

describe("ending a person link (FR-010)", () => {
  it("fr_010 a link of this document ends, even one whose role is now retired", () => {
    expect(endPersonLinkRefusal(DOCUMENT, { artefact: DOCUMENT.id, active: true })).toBeUndefined();
  });

  it("fr_010 a person link of another document, or none, is the one 404", () => {
    expect(endPersonLinkRefusal(DOCUMENT, { artefact: "5eed000e-0000-4000-8000-000000000002", active: true })).toEqual({ reason: "not_on_this_document" });
    expect(endPersonLinkRefusal(DOCUMENT, undefined)).toEqual({ reason: "not_on_this_document" });
  });
});
