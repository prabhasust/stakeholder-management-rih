// T-PARENT-01: the documents gateway takes the parent as {table, recordId} only and reads its scope and sensitivity
// through the records gateway (CON-08) as the user; the caller cannot name them (FR-003, FR-017; G2 note 3).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDocumentsGateway, type DocumentsGateway } from "../../services/bff/src/documents/documents-gateway";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import { startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";
import { groupsClearedForEveryFolder, recordStoreStandIn, type ParentRead } from "../helpers/record-store-stand-in";

describe("T-PARENT-01 the documents gateway reads the parent through CON-08", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());

  function gatewayWith(parent: Parameters<typeof recordStoreStandIn>[0], reads: ParentRead[]): DocumentsGateway {
    // No move in these tests: the event and alert functions are never called.
    return createDocumentsGateway({
      documents: harness.connector, records: createRecordsGateway(recordStoreStandIn(parent, reads)),
      sendSecurityEvent: () => undefined, raiseAlert: () => undefined,
    });
  }
  function userOf(personaId: string) {
    const context = harness.as(personaId);
    return { reference: personaId, token: context.userToken, groups: context.userGroups, confirmedGroups: groupsClearedForEveryFolder() };
  }
  const input = {
    parent: { table: "interaction", recordId: "INT-013" },
    fileName: "note.txt", title: "Note", documentType: "briefing-note", documentDate: "2026-11-30",
    content: Buffer.from("A placeholder note.", "utf8"),
  };

  it("stores into the folder of the parent CON-08 returns, reading it as the user with the request id", async () => {
    const reads: ParentRead[] = [];
    const user = userOf("SEED-USER-001");
    const result = await gatewayWith({ scope: "network", sensitivity: "sensitive" }, reads).forUser(user, "gw-request-0001").storeDocument(input);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.pointer.folder).toEqual(harness.folder("network", "sensitive"));
    expect(reads).toEqual([{ table: "interaction", id: "INT-013", userToken: user.token, requestIdentifier: "gw-request-0001" }]);
  });

  it.each(["scope", "sensitivity"])("refuses a %s sent by the caller with bad_data, and sends nothing", async (field) => {
    const reads: ParentRead[] = [];
    const result = await gatewayWith({ scope: "network", sensitivity: "sensitive" }, reads)
      .forUser(userOf("SEED-USER-001"), "gw-request-0002")
      .storeDocument({ ...input, parent: { ...input.parent, [field]: "network" } } as typeof input);
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(result.status === "failure" && result.error.fieldName).toBe(`parent.${field}`);
    expect(reads).toEqual([]);
    expect(harness.log()).toEqual([]);
  });

  it.each(["not_found", "unavailable"] as const)("returns CON-08's %s and sends nothing to SharePoint", async (category) => {
    const result = await gatewayWith({ failWith: category }, []).forUser(userOf("SEED-USER-001"), "gw-request-0003").storeDocument(input);
    expect(result.status === "failure" && result.error.category).toBe(category);
    expect(harness.log()).toEqual([]);
  });
});
