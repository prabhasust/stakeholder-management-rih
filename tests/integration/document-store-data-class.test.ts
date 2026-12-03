// T068: the data-class filter on a store request (T-DCF-01; FR-016, US7-s6, SIM-MCK-10, NFR-INT-08; data-model §4).
// SYS-004 may receive `general`, `sensitive` and `restricted` only. Those fields travel as the file's SharePoint list
// item fields (`listItem.fields`, contract operation updateListItemFields), as real Graph carries them (convergence
// feedback 1, item 2). A field of any other class is dropped before sending and named in the connector's diagnostic,
// never its value.
import { afterEach, describe, expect, it } from "vitest";
import { filesOf } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";

// One extra field of each of the seven classes; each value is a marker that must not reach the mock unless approved.
const EXTRA_FIELDS = {
  coverNote: { value: "MARKER-DCF-GENERAL", dataClass: "general" },
  handlingNote: { value: "MARKER-DCF-SENSITIVE", dataClass: "sensitive" },
  restrictedNote: { value: "MARKER-DCF-RESTRICTED", dataClass: "restricted" },
  authorName: { value: "MARKER-DCF-GENERAL-PERSONAL", dataClass: "general-personal" },
  stakeholderView: { value: "MARKER-DCF-OPINION", dataClass: "opinion" },
  accessKeyHint: { value: "MARKER-DCF-SECURITY", dataClass: "security" },
  customerAccount: { value: "MARKER-DCF-PROHIBITED", dataClass: "prohibited" },
};
const KEPT = { coverNote: "MARKER-DCF-GENERAL", handlingNote: "MARKER-DCF-SENSITIVE", restrictedNote: "MARKER-DCF-RESTRICTED" };
const DROPPED = ["authorName", "stakeholderView", "accessKeyHint", "customerAccount"];
const DROPPED_VALUES = ["MARKER-DCF-GENERAL-PERSONAL", "MARKER-DCF-OPINION", "MARKER-DCF-SECURITY", "MARKER-DCF-PROHIBITED"];

describe("T068 the data-class filter on a store request", () => {
  let harness: ConnectorHarness;
  afterEach(async () => harness?.close());

  it("T-DCF-01: sends the general, sensitive and restricted fields as the file's list item fields", async () => {
    harness = await startConnectorHarness();
    const requestId = newRequestId("store");
    const request = storeRequestFor("network", "sensitive", { extraFields: EXTRA_FIELDS });
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request);

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    // The mock holds exactly the three kept fields on the stored file, with their values.
    const [file] = filesOf(harness, request.hubDocumentId).map((stored) => harness.store().file(stored.id));
    expect(file?.listItemFields).toEqual(KEPT);
    // They reached the mock through the contract's list item fields operation, with this request's id.
    expect(harness.log().filter((entry) => entry.operation === "updateListItemFields" && entry.requestId === requestId)).toHaveLength(1);
  });

  it("T-DCF-01: sends no list item fields call when a store request has no approved extra field", async () => {
    harness = await startConnectorHarness();
    const requestId = newRequestId("store");
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), storeRequestFor("network", "general"));

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    expect(harness.log().filter((entry) => entry.operation === "updateListItemFields")).toEqual([]);
  });

  it("T-DCF-01: drops the four unapproved fields before sending and names them in the diagnostic", async () => {
    harness = await startConnectorHarness();
    const requestId = newRequestId("store");
    const request = storeRequestFor("network", "sensitive", { extraFields: EXTRA_FIELDS });
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request);

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === requestId && entry.operation === "storeDocument");
    expect(diagnostic?.omittedFieldNames.slice().sort()).toEqual(DROPPED.slice().sort());
    // The diagnostic names fields, never values.
    for (const value of Object.values(EXTRA_FIELDS)) expect(JSON.stringify(harness.diagnostics)).not.toContain(value.value);

    // Nothing of a dropped field reached the mock: not in a file name, a file's content, its list item fields, or the
    // request log.
    const store = harness.store();
    const held = filesOf(harness, request.hubDocumentId).map((file) => store.file(file.id));
    expect(held).toHaveLength(1);
    const reachedMock = JSON.stringify(harness.log())
      + held.map((file) => `${file?.name} ${file?.bytes.toString("utf8")} ${JSON.stringify(file?.listItemFields ?? {})}`).join(" ");
    for (const value of DROPPED_VALUES) expect(reachedMock).not.toContain(value);
    for (const name of DROPPED) expect(Object.keys(held[0]?.listItemFields ?? {})).not.toContain(name);
  });
});
