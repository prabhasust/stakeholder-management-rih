// T068: the data-class filter on a store request (T-DCF-01; FR-016, US7-s6, SIM-MCK-10, NFR-INT-08; data-model §4).
// SYS-004 may receive `general`, `sensitive` and `restricted` only. Those fields travel as the file's SharePoint list
// item fields (`listItem.fields`, contract operation updateListItemFields), as real Graph carries them (convergence
// feedback 1, item 2). A field of any other class is dropped before sending and named in the connector's diagnostic,
// never its value.
import { afterEach, describe, expect, it } from "vitest";
import { filesOf, letBreakerClose } from "../helpers/document-move-checks";
import { LABEL_OF, newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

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

  it("T-DCF-01 (T096): drops a kept-class field whose value is not text, a number or true/false, and names it", async () => {
    harness = await startConnectorHarness();
    const requestId = newRequestId("store");
    const request = storeRequestFor("network", "sensitive", {
      extraFields: {
        coverNote: { value: "MARKER-DCF-GENERAL", dataClass: "general" },
        meetingDetail: { value: { note: "MARKER-DCF-NOT-PLAIN" }, dataClass: "sensitive" },
      },
    });
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request);

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === requestId && entry.operation === "storeDocument");
    expect(diagnostic?.omittedFieldNames).toEqual(["meetingDetail"]);
    const [file] = filesOf(harness, request.hubDocumentId).map((stored) => harness.store().file(stored.id));
    expect(file?.listItemFields).toEqual({ coverNote: "MARKER-DCF-GENERAL" });
    // Neither its name nor its value reached the mock: not the file, its list item fields, or the request log.
    const reachedMock = JSON.stringify(harness.log()) + `${file?.name} ${file?.bytes.toString("utf8")} ${JSON.stringify(file?.listItemFields ?? {})}`;
    expect(reachedMock).not.toContain("MARKER-DCF-NOT-PLAIN");
    expect(reachedMock).not.toContain("meetingDetail");
  });
});

// T097 (T-DCF-02; FR-035, FR-010, FR-016, US1-s11, SC-013): a failed list item fields update never leaves a stored file
// without its label.
describe("T097 the label is applied even when the list item fields are not", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  it("T-DCF-02: a kept field that does not fit ListItemFields (300 characters of text) is dropped and named before any call", async () => {
    harness = await startConnectorHarness();
    const requestId = newRequestId("store");
    const request = storeRequestFor("network", "sensitive", {
      extraFields: {
        coverNote: { value: "MARKER-DCF-GENERAL", dataClass: "general" },
        longNote: { value: "L".repeat(300), dataClass: "general" },
        "bad name": { value: "MARKER-DCF-BAD-NAME", dataClass: "general" },
      },
    });
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001", requestId), request);

    expect(result.status === "success" && result.value.outcome).toBe("stored");
    const diagnostic = harness.diagnostics.find((entry) => entry.requestIdentifier === requestId && entry.operation === "storeDocument");
    expect(diagnostic?.omittedFieldNames.slice().sort()).toEqual(["bad name", "longNote"]);
    const [file] = filesOf(harness, request.hubDocumentId).map((stored) => harness.store().file(stored.id));
    expect(file?.listItemFields).toEqual({ coverNote: "MARKER-DCF-GENERAL" });
    expect(harness.labels.applyCalls()).toHaveLength(1);
  });

  for (const fault of [{ mode: "throttled", category: "throttled" }, { mode: "down", category: "unavailable" }] as const) {
    it(`T-DCF-02: ${fault.mode} on the list item fields update only: the label is still applied, the caller gets ${fault.category}, and a repeat completes`, async () => {
      // A Retry-After past the 30,000 ms call budget, so `throttled` is answered at once rather than waited out.
      harness = await startConnectorHarness({ retryAfterSeconds: 60 });
      const request = storeRequestFor("network", "sensitive", { extraFields: { coverNote: { value: "MARKER-DCF-GENERAL", dataClass: "general" } } });
      // The fault is on for the fields update and nothing else: the upload before it works.
      harness.onSend = (outgoing) => {
        harness.running.manager.setFault(harness.run.runId, outgoing.path.endsWith("/listItem/fields") ? fault.mode : "none");
      };
      useFakeTime();
      const { value: first } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001"), request), harness.busy);
      await letBreakerClose(harness);
      useRealTime();

      expect(first.status === "failure" && first.error.category).toBe(fault.category);
      const [stored] = filesOf(harness, request.hubDocumentId);
      expect(harness.labels.applyCalls().map((call) => call.document.itemId)).toEqual([stored.id]);

      harness.onSend = undefined;
      harness.running.manager.setFault(harness.run.runId, "none");
      const repeat = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
      expect(repeat.status === "success" && repeat.value.outcome).toBe("stored");
      expect(filesOf(harness, request.hubDocumentId)).toHaveLength(1);
      expect(harness.store().file(stored.id)?.listItemFields).toEqual({ coverNote: "MARKER-DCF-GENERAL" });
      expect(harness.labels.applyCalls().every((call) => call.labelId === LABEL_OF.sensitive)).toBe(true);
    });
  }

  it("T-DCF-02: the fields are set but the label fails: stored_label_not_applied, never stored", async () => {
    harness = await startConnectorHarness();
    harness.labels.failApplyWith = "unavailable";
    const request = storeRequestFor("network", "sensitive", { extraFields: { coverNote: { value: "MARKER-DCF-GENERAL", dataClass: "general" } } });
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);

    expect(result.status === "success" && [result.value.outcome, result.value.outcome === "stored_label_not_applied" && result.value.labelFailure])
      .toEqual(["stored_label_not_applied", "unavailable"]);
  });
});
