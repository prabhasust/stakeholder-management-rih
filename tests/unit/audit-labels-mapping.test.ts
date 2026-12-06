// CON-12 mapping (T088; TS-CONN-MAP; FR-026, FR-017, FR-027, SIM-CON-07): an audit record and a document's labels
// map from the tool's form to the hub's and back with nothing lost, a field the target may not receive is dropped and
// named, and a record that is not in the declared form is bad data, never partly used.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  AUDIT_OPERATIONS,
  fromWireAuditRecord,
  fromWireDocumentLabels,
  toWireAssignLabel,
  toWireAuditQuery,
  toWireAuditRecord,
  toWireRetentionLabel,
} from "../../connectors/audit-labels/mapping";

interface SeedRecord {
  itemId: string;
  kind?: string;
  operation?: string;
  objectItemId?: string;
  mockSeedForm: Record<string, unknown>;
}

const seedRecords = (JSON.parse(readFileSync("data/synthetic/seeds/sys-010.json", "utf8")) as { records: SeedRecord[] }).records;
// The two fault fixtures are served only in duplicate and bad-data modes; the mapping test is about the real forms.
const auditSeedRecords = seedRecords.filter((record) => record.kind === "audit-event" && !record.itemId.startsWith("FAULT-"));
const labelSeedRecords = seedRecords.filter((record) => record.kind === "document-labels");

/** The mock stamps createdDateTime when it serves a record; the seed holds only an offset. */
const withTime = (form: Record<string, unknown>): Record<string, unknown> => ({ ...form, createdDateTime: "2026-12-01T09:00:00.000Z" });

describe("SIM-CON-07 FR-026: audit records round trip with nothing lost", () => {
  it("reads at least one record from the seed", () => {
    expect(auditSeedRecords.length).toBeGreaterThan(0);
  });

  it.each(auditSeedRecords.map((record) => [record.itemId, record] as const))("%s: tool form to hub form and back is the same", (_id, record) => {
    const wire = withTime(record.mockSeedForm);
    expect(toWireAuditRecord(fromWireAuditRecord(wire))).toEqual(wire);
  });

  it("maps each tool operation to the hub's event type (FR-016)", () => {
    expect(AUDIT_OPERATIONS).toEqual({
      FileAccessed: "record.read",
      FileModified: "record.change",
      FileDownloaded: "record.export",
      SharingSet: "permission.change",
      SiteCollectionAdminAdded: "admin.action",
    });
    // The seed's own operation word (read, change, export, permission_change, admin_action) agrees with the mapping.
    const seedWord: Record<string, string> = { read: "record.read", change: "record.change", export: "record.export", permission_change: "permission.change", admin_action: "admin.action" };
    for (const record of auditSeedRecords) {
      expect(fromWireAuditRecord(withTime(record.mockSeedForm)).eventType, record.itemId).toBe(seedWord[record.operation ?? ""]);
    }
  });

  it("carries the time, the user, the object, the label and the site into the hub's form", () => {
    const [first] = auditSeedRecords;
    const mapped = fromWireAuditRecord(withTime(first.mockSeedForm));
    expect(mapped).toMatchObject({
      id: first.mockSeedForm.id,
      at: "2026-12-01T09:00:00.000Z",
      userId: first.mockSeedForm.userId,
      objectId: first.mockSeedForm.objectId,
      operation: first.mockSeedForm.operation,
    });
    expect(mapped.sensitivityLabelId).toBeDefined();
    expect(mapped.siteUrl).toMatch(/^https:\/\/simulated\.invalid\//);
  });
});

describe("FR-026 SIM-CON-08: a record that is not in the declared form is bad data", () => {
  const good = withTime(auditSeedRecords[0].mockSeedForm);
  const { id: _id, ...withoutId } = good;
  const refused: Array<[string, unknown]> = [
    ["a missing field", withoutId],
    ["an operation the hub does not know", { ...good, operation: "MailboxLogin" }],
    ["a field the form does not declare", { ...good, userPrincipalName: "synthetic.person@example.invalid" }],
    ["a user that is an address, not a directory identifier", { ...good, userId: "synthetic.person@example.invalid" }],
    ["a time that is not a time", { ...good, createdDateTime: "yesterday" }],
    ["text that is not an object", "{\"unfinished\": [1, 2"],
    ["the malformed fault fixture", seedRecords.find((record) => record.itemId === "FAULT-SYS-010-MALFORMED")?.mockSeedForm],
  ];

  it.each(refused)("refuses %s", (_name, wire) => {
    expect(() => fromWireAuditRecord(wire)).toThrow(expect.objectContaining({ category: "bad_data" }));
  });
});

describe("FR-017 FR-027: what is sent to the tool", () => {
  it("sends only the window, as the audit query declares it", () => {
    expect(toWireAuditQuery({ start: "2026-12-01T00:00:00.000Z", end: "2026-12-01T09:00:00.000Z" })).toEqual({
      displayName: "srih-audit-forward",
      filterStartDateTime: "2026-12-01T00:00:00.000Z",
      filterEndDateTime: "2026-12-01T09:00:00.000Z",
    });
  });

  it("sends a label change as the label id, the standard method and, when given, the justification", () => {
    expect(toWireAssignLabel({ sensitivityLabelId: "label-a" }).wire).toEqual({ sensitivityLabelId: "label-a", assignmentMethod: "standard" });
    expect(toWireAssignLabel({ sensitivityLabelId: "label-a", justificationText: "Reviewed by the owner" }).wire).toEqual({
      sensitivityLabelId: "label-a",
      assignmentMethod: "standard",
      justificationText: "Reviewed by the owner",
    });
  });

  it("drops a field the target may not receive and names it, never sending it", () => {
    const sent = toWireAssignLabel({ sensitivityLabelId: "label-a", stakeholderWorkEmail: "synthetic.person@example.invalid" } as never);
    expect(sent.wire).not.toHaveProperty("stakeholderWorkEmail");
    expect(sent.omittedFieldNames).toEqual(["stakeholderWorkEmail"]);
  });

  it("sends a retention label as its name only", () => {
    expect(toWireRetentionLabel("placeholder-retention-a")).toEqual({ name: "placeholder-retention-a" });
  });
});

describe("SIM-CON-07: a document's labels round trip", () => {
  it.each(labelSeedRecords.map((record) => [record.itemId, record] as const))("%s: the labels read back are the ones the seed holds", (_id, record) => {
    const form = record.mockSeedForm as { sensitivityLabelId: string; retentionLabelName: string };
    const labels = fromWireDocumentLabels({ labels: [{ sensitivityLabelId: form.sensitivityLabelId }] }, { name: form.retentionLabelName });
    expect(labels).toEqual({ sensitivityLabelId: form.sensitivityLabelId, retentionLabelName: form.retentionLabelName });
  });

  it("a document with no label reads as undefined, not as an empty text", () => {
    expect(fromWireDocumentLabels({ labels: [] }, undefined)).toEqual({ sensitivityLabelId: undefined, retentionLabelName: undefined });
  });

  it("refuses a labels reply that is not in the declared form", () => {
    expect(() => fromWireDocumentLabels({ labels: "none" }, undefined)).toThrow(expect.objectContaining({ category: "bad_data" }));
    expect(() => fromWireDocumentLabels({ labels: [{ sensitivityLabelId: 7 }] }, undefined)).toThrow(expect.objectContaining({ category: "bad_data" }));
    expect(() => fromWireDocumentLabels({ labels: [] }, { name: 7 })).toThrow(expect.objectContaining({ category: "bad_data" }));
  });
});
