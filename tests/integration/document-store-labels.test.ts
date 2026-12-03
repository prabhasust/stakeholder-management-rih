// T-LBL-01, T-LBL-02, T-LBL-03: labels go through CON-12, and a failed label call is never hidden (FR-007, FR-035,
// US1-s10, US1-s11, FS-DOC-04). The CON-12 double implements F-008's imported AuditLabelsPort and fails on demand.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LABEL_OF, seededDocuments, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";

describe("document store: labels through CON-12", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());
  const document = seededDocuments().find((item) => item.scope === "network" && item.sensitivity === "sensitive" && !item.plant);

  it("T-LBL-01 reads the label once and says whether it matches the folder's level", async () => {
    if (!document) throw new Error("The seed has no plain network sensitive document.");
    const ref = harness.seedRef(document);
    harness.labels.labelOnRead.set(ref.itemId, LABEL_OF.sensitive);
    const matching = await harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), ref);
    expect(matching.status === "success" && matching.value.labelCheck).toBe("matches");
    expect(matching.status === "success" && matching.value.sensitivityLabelId).toBe(LABEL_OF.sensitive);
    expect(harness.labels.calls.filter((call) => call.kind === "read")).toHaveLength(1);

    harness.labels.labelOnRead.set(ref.itemId, LABEL_OF.general);
    const other = await harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), ref);
    expect(other.status === "success" && other.value.labelCheck).toBe("does_not_match");
    expect(harness.labels.calls.filter((call) => call.kind === "read")).toHaveLength(2);
  });

  it("T-LBL-03 still returns the pointer when the label read fails, with labelCheck unknown and the category", async () => {
    if (!document) throw new Error("The seed has no plain network sensitive document.");
    harness.labels.failReadWith = "unavailable";
    const result = await harness.connector.readDocumentDetails(harness.as("SEED-USER-001"), harness.seedRef(document));
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.ref).toEqual(harness.seedRef(document));
    expect(result.value.labelCheck).toBe("unknown");
    expect(result.value.labelFailure).toBe("unavailable");
  });

  it("T-LBL-02 reports stored_label_not_applied with the category when the label call fails on a store, never stored", async () => {
    harness.labels.failApplyWith = "forbidden";
    const request = storeRequestFor("network", "sensitive");
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.outcome).toBe("stored_label_not_applied");
    expect(result.value.labelFailure).toBe("forbidden");
    expect(result.value.pointer.labelCheck).not.toBe("matches");
    expect([...harness.store().files.values()].filter((file) => file.name.startsWith(request.hubDocumentId))).toHaveLength(1);
  });
});
