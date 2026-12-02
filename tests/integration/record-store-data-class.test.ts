// The connector sends a field only if the record store is approved to receive its data class (T-DCF-01;
// FR-009, FR-011, NFR-INT-08, SIM-MCK-10, CF-09).
// Two differences from the task text, recorded in implementation-notes.md:
// - no contract column has the class `prohibited` (T-DM-10 refuses such names as bad_data, before any send), so the
//   class that is not approved is `restricted`, taken out of a store approved for the other six;
// - the contract has no writable `security` column (only the audit entry holds it, read-only), so that class is
//   checked against the approved list in the settings.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { classOf, vendorColumnOf } from "../../connectors/record-store/mapping";
import { APPROVED_DATA_CLASSES, DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { sample } from "../support/records-samples";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const diagnostics: ConnectorDiagnostic[] = [];
let harness: ConnectorHarness;
let withoutRestricted: ConnectorHarness;
const onDiagnostic = (entry: ConnectorDiagnostic): void => { diagnostics.push(entry); };
beforeAll(async () => {
  harness = await startConnectorHarness({}, { onDiagnostic });
  withoutRestricted = await startConnectorHarness({}, { onDiagnostic, approvedDataClasses: APPROVED_DATA_CLASSES.filter((dataClass) => dataClass !== "restricted") });
});
afterAll(async () => { await harness.close(); await withoutRestricted.close(); });

// One field of each class the contract lets a caller write.
const CAPTURE = { sourceType: "email", status: "new", scope: "network", sensitivity: "general", proposedMatches: "a match", proposedSummaryAndFields: "a proposal" };
const SENT = [
  { table: "organisation", fields: sample.organisation({ name: "Class Agency" }), byClass: { public: "name", general: "scope" } },
  { table: "interaction", fields: sample.interaction({ summary: "A summary", notes: "A note" }), byClass: { sensitive: "summary", opinion: "notes" } },
  { table: "capture-item", fields: CAPTURE, byClass: { "general-personal": "proposedMatches", restricted: "proposedSummaryAndFields" } },
] as const;

describe("T-DCF-01 approved classes are sent", () => {
  it("settings approve all seven classes", () => {
    expect([...DEFAULT_CONNECTOR_SETTINGS.approvedDataClasses].sort()).toEqual([...APPROVED_DATA_CLASSES].sort());
    expect(DEFAULT_CONNECTOR_SETTINGS.approvedDataClasses).toContain("security");
  });

  it.each(SENT)("sends one field of each class held by $table", async ({ table, fields, byClass }) => {
    const before = requestLogOf(harness).length;
    const result = await harness.connector.createRecord(harness.as("SEED-USER-004"), table, fields);
    expect(result.status).toBe("success");

    const received = requestLogOf(harness).slice(before).flatMap((entry) => entry.fieldNames);
    for (const [dataClass, field] of Object.entries(byClass)) {
      expect(classOf(table, field)).toBe(dataClass);
      expect(received, `${dataClass} field ${field}`).toContain(vendorColumnOf(table, field));
    }
  });
});

describe("T-DCF-01 a class the store is not approved for is dropped and named", () => {
  it("sends the other fields, leaves the restricted one out of the request and names it in the diagnostic", async () => {
    diagnostics.length = 0;
    const before = requestLogOf(withoutRestricted).length;
    const result = await withoutRestricted.connector.createRecord(withoutRestricted.as("SEED-USER-004"), "capture-item", CAPTURE);
    expect(result.status).toBe("success");

    const received = requestLogOf(withoutRestricted).slice(before).flatMap((entry) => entry.fieldNames);
    expect(received).toContain(vendorColumnOf("capture-item", "proposedMatches"));
    expect(received).not.toContain(vendorColumnOf("capture-item", "proposedSummaryAndFields"));
    expect(diagnostics.find((entry) => entry.operation === "createRecord")?.omittedFieldNames).toEqual(["proposedSummaryAndFields"]);
    expect(JSON.stringify(diagnostics)).not.toContain("a proposal");
  });

  it("also drops it from a change to an existing record", async () => {
    const { proposedSummaryAndFields: _left, ...withoutProposal } = CAPTURE;
    const created = await withoutRestricted.connector.createRecord(withoutRestricted.as("SEED-USER-004"), "capture-item", withoutProposal);
    if (created.status !== "success") throw new Error("setup failed");
    diagnostics.length = 0;
    const changed = await withoutRestricted.connector.updateRecord(
      withoutRestricted.as("SEED-USER-004"), "capture-item", created.value.id, created.value.version, { proposedSummaryAndFields: "later proposal", status: "confirmed" },
    );
    expect(changed.status).toBe("success");
    expect(diagnostics.find((entry) => entry.operation === "updateRecord")?.omittedFieldNames).toEqual(["proposedSummaryAndFields"]);
  });
});
