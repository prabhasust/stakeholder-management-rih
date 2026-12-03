// T-AUD-01: the audience preview names groups only, and a folder the user may not open gets the same answer as a
// missing one (FR-036, US1-s12).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";

describe("T-AUD-01 audience preview", () => {
  let harness: ConnectorHarness;
  beforeEach(async () => { harness = await startConnectorHarness(); });
  afterEach(async () => harness.close());

  it("returns the network sensitive group only to SEED-USER-001, with no member and no user permission", async () => {
    const result = await harness.connector.previewAudience(harness.as("SEED-USER-001"), harness.folder("network", "sensitive"));
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.map((group) => group.groupId)).toEqual(["group-network-sensitive"]);
    for (const group of result.value) {
      expect(Object.keys(group).sort()).toEqual(["displayName", "groupId", "role"]);
      expect(["read", "write"]).toContain(group.role);
    }
    expect(JSON.stringify(result.value)).not.toMatch(/SEED-USER|MOCK-[A-Z]+-PERSONA/);
  });

  it("answers forbidden to SEED-USER-003, the same as for a missing folder", async () => {
    const hidden = await harness.connector.previewAudience(harness.as("SEED-USER-003"), harness.folder("network", "sensitive"));
    const missing = await harness.connector.previewAudience(harness.as("SEED-USER-003"), { ...harness.folder("retail-facing", "general"), folderItemId: "folder-does-not-exist" });
    expect(hidden.status === "failure" && hidden.error.category).toBe("forbidden");
    expect(missing.status === "failure" && missing.error).toEqual(hidden.status === "failure" && hidden.error);
  });
});
