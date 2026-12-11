// T-ID-01, T-ID-02, T-OPS-01: the connector acts as the signed-in user, refuses a service identity on every user
// operation before any call, needs the service identity for folder set-up, and offers exactly the eight operations of
// the port (FR-001, FR-002, FR-008, US1-s8, US1-s9, SIM-CON-06, NFR-SEC-A11).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DOCUMENT_STORE_OPERATIONS } from "../../connectors/document-store/port";
import { seededDocuments, startConnectorHarness, storeRequestFor, type ConnectorHarness } from "../helpers/document-store-harness";

describe("T-ID-01 every user operation reaches the mock with the user's own token", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());

  it("sends every request of list, read, download, store and preview with SEED-USER-001's user token", async () => {
    const user = (): ReturnType<ConnectorHarness["as"]> => harness.as("SEED-USER-001");
    const document = seededDocuments().find((item) => item.scope === "network" && item.sensitivity === "sensitive" && !item.plant);
    if (!document) throw new Error("The seed has no plain network sensitive document.");

    expect((await harness.connector.listFolders(user())).status).toBe("success");
    expect((await harness.connector.listDocuments(user(), harness.folder("network", "sensitive"))).status).toBe("success");
    expect((await harness.connector.readDocumentDetails(user(), harness.seedRef(document))).status).toBe("success");
    expect((await harness.connector.downloadDocument(user(), harness.seedRef(document))).status).toBe("success");
    expect((await harness.connector.storeDocument(user(), storeRequestFor("network", "sensitive"))).status).toBe("success");
    expect((await harness.connector.previewAudience(user(), harness.folder("network", "sensitive"))).status).toBe("success");

    const tokenRequests = harness.log().filter((entry) => entry.tokenKind !== "none");
    expect(tokenRequests.length).toBeGreaterThan(0);
    for (const entry of tokenRequests) {
      expect(entry.tokenKind).toBe("user");
      expect(entry.persona).toBe("SEED-USER-001");
    }
  });

  it("refuses a service identity on every user operation with forbidden, and the mock receives nothing", async () => {
    const asService = { ...harness.as("SEED-USER-001"), identity: { kind: "service" as const, reference: "MOCK-BACKGROUND-SERVICE-PERSONA" } };
    const document = seededDocuments()[0];
    const ref = harness.seedRef(document);
    const results = [
      await harness.connector.listFolders(asService),
      await harness.connector.listDocuments(asService, harness.folder("network", "general")),
      await harness.connector.readDocumentDetails(asService, ref),
      await harness.connector.downloadDocument(asService, ref),
      await harness.connector.storeDocument(asService, storeRequestFor("network", "general")),
      await harness.connector.moveDocument(asService, {
        hubDocumentId: crypto.randomUUID(), from: ref, parentNow: { scope: "network", sensitivity: "sensitive" }, target: { scope: "network", sensitivity: "sensitive" },
      }),
      await harness.connector.previewAudience(asService, harness.folder("network", "general")),
    ];
    for (const result of results) {
      expect(result.status).toBe("failure");
      if (result.status === "failure") expect(result.error.category).toBe("forbidden");
    }
    expect(harness.log()).toEqual([]);
  });
});

describe("T-ID-02 folder set-up needs the service identity", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());

  it("returns forbidden for a signed-in identity before any call", async () => {
    const signedIn = { identity: { kind: "signed-in" as const, reference: "SEED-USER-004" }, requestContext: { requestIdentifier: "setup-as-user-0001" } };
    const result = await harness.connector.setUpScopeFolders(signedIn, "network");
    expect(result.status).toBe("failure");
    if (result.status === "failure") expect(result.error.category).toBe("forbidden");
    expect(harness.log()).toEqual([]);
  });
});

describe("T-OPS-01 the connector offers exactly the nine operations of the port (eight, and F-024's relabelDocument)", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());

  it("lists exactly the nine names, none a delete, and the only label operation is relabelDocument", () => {
    const result = harness.connector.capabilities();
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    // F-024 CR-F024-03 B (port 1.1.0) adds `relabelDocument`: the one label operation, as the signed-in user.
    expect([...result.value].sort()).toEqual([
      "downloadDocument", "listDocuments", "listFolders", "moveDocument", "previewAudience", "readDocumentDetails", "relabelDocument", "setUpScopeFolders", "storeDocument",
    ]);
    expect(result.value).toEqual([...DOCUMENT_STORE_OPERATIONS]);
    for (const name of result.value) expect(name).not.toMatch(/delete|remove|restore/i);
    expect(result.value.filter((name) => /label/i.test(name))).toEqual(["relabelDocument"]);
  });
});
