// F-024 T006 (TS-27 documents and labels part; FR-003, FR-005, FR-025, FR-035, SC-011, FS-DOC-04, NFR-SEC-A11,
// SIM-CON-08, SIM-MCK-05; CR-F024-03): CON-05 and the CON-12 label path for the document change. A store request that
// carries `retentionLabelName` sends both labels in one CON-12 call; a label that fails leaves the file stored and says
// so; `relabelDocument` is the one new operation (as the signed-in user, never the service); any well-formed type code
// is stored; live mode is refused; and each new shape behaves under the five fault modes. The CON-12 double stands in
// for the labels mock (it records the call and reads both labels back). A person runs this file in sandbox mode.
import { afterEach, describe, expect, it } from "vitest";
import { createDocumentStoreConnector, type DocumentStoreConnector } from "../../connectors/document-store";
import type { DocumentCallContext, DocumentRef } from "../../connectors/document-store/port";
import { documentAnswerKeySeededBackends } from "../support/document-store";
import { filesOf } from "../helpers/document-move-checks";
import { LABEL_OF, newRequestId, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

const RETENTION = "Retain 7 years";

const relabel = (harness: ConnectorHarness, context: DocumentCallContext, ref: DocumentRef, retentionLabelName = RETENTION) =>
  harness.connector.relabelDocument(context, ref, { retentionLabelName });

let harness: ConnectorHarness;
afterEach(async () => {
  useRealTime();
  await harness?.close();
});

async function storeOne(overrides: Record<string, unknown> = {}) {
  const request = storeRequestFor("network", "sensitive", overrides);
  const result = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
  if (result.status !== "success") throw new Error(`could not store: ${JSON.stringify(result)}`);
  return { request, outcome: result.value };
}

describe("TS-27 CON-05 store with a retention label (CR-F024-03 A)", () => {
  it("fr_003 sends the sensitivity label and the retention label in one CON-12 call, and both read back", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne({ retentionLabelName: RETENTION });
    expect(outcome.outcome).toBe("stored");
    const applied = harness.labels.applyCalls();
    expect(applied).toHaveLength(1);
    expect(applied[0]).toMatchObject({ labelId: LABEL_OF.sensitive, retentionLabelName: RETENTION });
    const read = await harness.labels.readLabels(outcome.pointer.ref, { userToken: "test-only-user-token" } as never);
    expect(read).toMatchObject({ sensitivityLabelId: LABEL_OF.sensitive, retentionLabelName: RETENTION });
  });

  it("fr_035 a failed label call gives stored_label_not_applied with labelFailure, and the file stays stored", async () => {
    harness = await startConnectorHarness();
    harness.labels.failApplyWith = "forbidden";
    const { request, outcome } = await storeOne({ retentionLabelName: RETENTION });
    expect(outcome).toMatchObject({ outcome: "stored_label_not_applied", labelFailure: "forbidden" });
    expect(filesOf(harness, request.hubDocumentId)).toHaveLength(1);
  });

  it("fr_003 a store request with no retention label still sends the sensitivity label alone", async () => {
    harness = await startConnectorHarness();
    await storeOne();
    expect(harness.labels.applyCalls()[0]).toMatchObject({ labelId: LABEL_OF.sensitive, retentionLabelName: undefined });
  });
});

describe("TS-27 CON-05 relabelDocument (CR-F024-03 B)", () => {
  it("fr_003 as the signed-in user applies the folder level's label and the retention label, and says labelled", async () => {
    harness = await startConnectorHarness();
    harness.labels.failApplyWith = "unavailable";
    const { outcome } = await storeOne({ retentionLabelName: RETENTION });
    expect(outcome.outcome).toBe("stored_label_not_applied");
    harness.labels.failApplyWith = undefined;
    const context = harness.as("SEED-USER-001");
    const result = await relabel(harness, context, outcome.pointer.ref);
    expect(result.status === "success" && result.value.outcome).toBe("labelled");
    const call = harness.labels.applyCalls().at(-1);
    expect(call).toMatchObject({ labelId: LABEL_OF.sensitive, retentionLabelName: RETENTION, userToken: context.userToken });
  });

  it("fr_035 says label_not_applied with the category when CON-12 refuses", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne();
    harness.labels.failApplyWith = "throttled";
    const result = await relabel(harness, harness.as("SEED-USER-001"), outcome.pointer.ref);
    expect(result.status === "success" && result.value).toMatchObject({ outcome: "label_not_applied", labelFailure: "throttled" });
  });

  it("nfr_sec_a11 a service identity is refused, and no label call is made", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne();
    const before = harness.labels.applyCalls().length;
    const result = await relabel(harness, harness.service() as unknown as DocumentCallContext, outcome.pointer.ref);
    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(harness.labels.applyCalls()).toHaveLength(before);
  });

  it("nfr_sec_a11 a service identity is refused on storeDocument too", async () => {
    harness = await startConnectorHarness();
    const serviceContext = { ...harness.as("SEED-USER-001"), identity: { kind: "service" as const, reference: "MOCK-BACKGROUND-SERVICE-PERSONA" } };
    const result = await harness.connector.storeDocument(serviceContext, storeRequestFor("network", "sensitive"));
    expect(result.status === "failure" && result.error.category).toBe("forbidden");
  });

  it("fr_005 a user who cannot open the item's folder gets not_found or forbidden and no label call", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne();
    const before = harness.labels.applyCalls().length;
    // SEED-USER-004 holds both scopes; a user of neither scope cannot open the folder. Find one by the persona list.
    const other = Object.keys(harness.run.tokens).find((persona) => persona !== "SEED-USER-001" && !harness.run.groups[persona]?.length);
    if (!other) return;
    const result = await relabel(harness, harness.as(other), outcome.pointer.ref);
    expect(result.status).toBe("failure");
    expect(harness.labels.applyCalls()).toHaveLength(before);
  });
});

describe("TS-27 CON-05 type codes are the hub's setting (CR-F024-03 C)", () => {
  it("fr_008 stores a type code outside F-007's old seven", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne({ documentType: "ministerial-letter" });
    expect(outcome.outcome).toBe("stored");
    expect(outcome.pointer.documentType).toBe("ministerial-letter");
  });

  it.each(["Letter", "1letter", "has space", "", "a".repeat(101)])("fr_008 refuses the code %j that breaks ^[a-z][a-z0-9-]{0,99}$", async (code) => {
    harness = await startConnectorHarness();
    const request = storeRequestFor("network", "sensitive", { documentType: code });
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(filesOf(harness, request.hubDocumentId)).toEqual([]);
  });

  it("fr_008 accepts a code of exactly 100 characters", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne({ documentType: `a${"b".repeat(99)}` });
    expect(outcome.outcome).toBe("stored");
  });
});

describe("TS-27 CON-05 live mode is refused", () => {
  it("nfr_sec_a11 the factory refuses live mode with an explicit error", () => {
    const build = (): DocumentStoreConnector => createDocumentStoreConnector({
      environment: "developer", mode: "live", simulatedUrl: "https://127.0.0.1:3444", processingLocation: "Australia",
      labels: {} as never, serviceCredential: "x",
    });
    expect(build).toThrow(/live/i);
  });
});

describe("TS-27 five fault modes for the new shapes", () => {
  const setFault = (mode: "none" | "down" | "throttled" | "slow" | "bad_data" | "duplicate") => harness.running.manager.setFault(harness.run.runId, mode);

  it("sim_mck_05 store with a retention label: throttled throughout ends throttled with nothing stored", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 2 });
    const request = storeRequestFor("network", "sensitive", { retentionLabelName: RETENTION });
    setFault("throttled");
    useFakeTime();
    const { value } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001"), request), harness.busy);
    expect(value.status === "failure" && value.error.category).toBe("throttled");
    expect(filesOf(harness, request.hubDocumentId)).toEqual([]);
  });

  it("sim_mck_05 store with a retention label: down gives unavailable with nothing stored and no label call", async () => {
    harness = await startConnectorHarness();
    const request = storeRequestFor("network", "sensitive", { retentionLabelName: RETENTION });
    setFault("down");
    useFakeTime();
    const { value } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001"), request), harness.busy);
    expect(value.status === "failure" && value.error.category).toBe("unavailable");
    expect(filesOf(harness, request.hubDocumentId)).toEqual([]);
    expect(harness.labels.applyCalls()).toEqual([]);
  });

  it("sim_mck_05 store with a retention label: slow on the upload gives timeout and no second upload", async () => {
    harness = await startConnectorHarness();
    const request = storeRequestFor("network", "sensitive", { retentionLabelName: RETENTION });
    let uploads = 0;
    let uploadSent = false;
    harness.onSend = (outgoing) => { if (outgoing.method === "PUT") { uploadSent = true; uploads += 1; setFault("slow"); } };
    useFakeTime();
    const { value } = await settle(() => harness.connector.storeDocument(harness.as("SEED-USER-001"), request), () => harness.busy() && !uploadSent);
    expect(value.status === "failure" && value.error.category).toBe("timeout");
    expect(uploads).toBe(1);
  });

  it("sim_mck_05 store with a retention label: duplicate stores one file", async () => {
    harness = await startConnectorHarness();
    const request = storeRequestFor("network", "sensitive", { retentionLabelName: RETENTION });
    setFault("duplicate");
    const result = await harness.connector.storeDocument(harness.as("SEED-USER-001"), request);
    expect(result.status).toBe("success");
    expect(filesOf(harness, request.hubDocumentId)).toHaveLength(1);
  });

  it("sim_mck_05 relabel: the folder read under each fault gives its category and no label call", async () => {
    harness = await startConnectorHarness({ retryAfterSeconds: 1 });
    const { outcome } = await storeOne();
    const before = harness.labels.applyCalls().length;
    for (const [mode, category] of [["down", "unavailable"], ["throttled", "throttled"], ["bad_data", "bad_data"]] as const) {
      setFault(mode);
      useFakeTime();
      const { value } = await settle(() => relabel(harness, harness.as("SEED-USER-001", newRequestId("relabel")), outcome.pointer.ref), harness.busy);
      useRealTime();
      expect(value.status === "failure" && value.error.category, mode).toBe(category);
      expect(harness.labels.applyCalls(), mode).toHaveLength(before);
    }
  });

  it("sim_mck_05 relabel: duplicate applies the labels once", async () => {
    harness = await startConnectorHarness();
    const { outcome } = await storeOne();
    const before = harness.labels.applyCalls().length;
    setFault("duplicate");
    const result = await relabel(harness, harness.as("SEED-USER-001"), outcome.pointer.ref);
    expect(result.status === "success" && result.value.outcome).toBe("labelled");
    expect(harness.labels.applyCalls()).toHaveLength(before + 1);
  });
});

// The expected results come from the document answer key (T018, T020): this part is fully green at T020, and it fails on
// a key with no SYS-004 or SYS-010 entry so that an empty replay cannot pass.
describe("TS-27 the answer key's seeded backends for SYS-004 and SYS-010", () => {
  it.each(["SYS-004", "SYS-010"])("sc_011 %s has entries, each with CON-05 or CON-12 results", (backend) => {
    const entries = documentAnswerKeySeededBackends().filter((entry) => entry.backends.includes(backend));
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.expectedConnectorResults.some((result) => result.connector === "CON-05" || result.connector === "CON-12"), entry.caseId).toBe(true);
    }
  });
});
