// T062: the register gate on folder set-up (T-SET-05; FR-008; OI-02). Outside simulated mode, folder set-up is refused
// with `forbidden` naming OI-02, and makes no call, until the application scope for set-up is approved. The approval is
// a connector setting a person sets from the permission register; here it is read from a register-shaped fixture, never
// from the human-owned register. Nothing else is gated by it: a move across scopes removes the old item as the user (C1).
import * as fs from "node:fs";
import { parse } from "yaml";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDocumentStoreConnector, type DocumentStoreConnector } from "../../connectors/document-store";
import { detailsOf } from "../../connectors/document-store/port";
import { moveRequestFor, storeForMove } from "../helpers/document-move-checks";
import { newRequestId, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";

// Counts every file read and write, so the test can show the set-up call touches no file.
vi.mock("node:fs", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs")>();
  return { ...original, readFileSync: vi.fn(original.readFileSync), writeFileSync: vi.fn(original.writeFileSync) };
});

const REGISTER_FIXTURE = "tests/fixtures/f007/permission-register-sites-selected-proposed.yaml";

/** Whether the fixture approves the set-up scope: the value a person would give the connector setting. */
function setUpScopeApprovedIn(path: string): boolean {
  const register = parse(fs.readFileSync(path, "utf8")) as { permissions: Array<{ scope: string; status: string }> };
  return register.permissions.some((entry) => entry.scope === "Sites.Selected" && entry.status === "approved");
}

describe("T062 folder set-up waits for the register", () => {
  let harness: ConnectorHarness;
  afterEach(async () => harness?.close());

  function sandboxConnector(approved: boolean): DocumentStoreConnector {
    return createDocumentStoreConnector({
      environment: "developer",
      mode: "sandbox",
      // The documents mock stands in for the sandbox address; a person runs the real sandbox (NFR-INT-11).
      simulatedUrl: harness.running.url,
      sandboxUrl: harness.running.url,
      processingLocation: "Australia",
      caCertificatePem: harness.running.certificatePem,
      labels: harness.labels,
      serviceCredential: harness.run.serviceToken,
      sitesSelectedApproved: approved,
    });
  }

  it("T-SET-05: in sandbox mode while the scope is proposed, set-up is forbidden naming OI-02, with no call and no file touched", async () => {
    harness = await startConnectorHarness();
    const approved = setUpScopeApprovedIn(REGISTER_FIXTURE);
    expect(approved).toBe(false);
    const connector = sandboxConnector(approved);
    vi.mocked(fs.readFileSync).mockClear();
    vi.mocked(fs.writeFileSync).mockClear();
    const requestId = newRequestId("setup");

    const result = await connector.setUpScopeFolders(harness.service(requestId), "network");

    expect(result.status === "failure" && result.error.category).toBe("forbidden");
    expect(detailsOf(result)?.message).toContain("OI-02");
    expect(harness.log().filter((entry) => entry.requestId === requestId)).toEqual([]);
    expect(vi.mocked(fs.readFileSync)).not.toHaveBeenCalled();
    expect(vi.mocked(fs.writeFileSync)).not.toHaveBeenCalled();
  });

  it("the setting defaults to not approved", async () => {
    harness = await startConnectorHarness();
    const connector = createDocumentStoreConnector({
      environment: "developer", mode: "sandbox", simulatedUrl: harness.running.url, sandboxUrl: harness.running.url,
      processingLocation: "Australia", caCertificatePem: harness.running.certificatePem, labels: harness.labels, serviceCredential: harness.run.serviceToken,
    });
    const result = await connector.setUpScopeFolders(harness.service(), "network");
    expect(result.status === "failure" && result.error.category).toBe("forbidden");
  });

  it("gates nothing else: a move across scopes in sandbox mode, with the scope still proposed, completes as the user", async () => {
    harness = await startConnectorHarness();
    const stored = await storeForMove(harness, "SEED-USER-004", "network", "sensitive");
    const connector = sandboxConnector(false);
    const result = await connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, "retail-facing", "sensitive"));
    expect(result.status === "success" && result.value.outcome).toBe("moved");
    expect(harness.log().filter((entry) => entry.tokenKind === "service")).toEqual([]);
  });
});
