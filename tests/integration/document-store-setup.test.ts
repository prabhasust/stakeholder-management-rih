// T061: folder set-up as the hub service identity (T-SET-01, T-SET-02, T-SET-03; FR-008, FR-037). It is safe to
// repeat: it creates only what is missing, reports drift, and never changes a permission that is already there.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT_PATH, readFolderLayout, type FolderLayout } from "../../connectors/document-store/folder-layout";
import { newRequestId, startConnectorHarness, type ConnectorHarness } from "../helpers/document-store-harness";

const SET_UP_WRITES = new Set(["createLibrary", "createFolder", "grantFolderPermission"]);

/** The hub's layout with one more placeholder scope, added in the setting only (no code change, FR-037). */
function layoutWithNewScope(): FolderLayout {
  const setting = JSON.parse(readFileSync(DEFAULT_LAYOUT_PATH, "utf8")) as { version: string; scopes: unknown[] };
  setting.version = "1.1.0";
  setting.scopes.push({
    scope: "placeholder-scope-c",
    libraryName: "Placeholder scope C",
    folders: ["general", "sensitive", "restricted"].map((level) => ({ level, folderName: level, groupId: `group-placeholder-scope-c-${level}` })),
  });
  return readFolderLayout(setting);
}

describe("T061 folder set-up", () => {
  let harness: ConnectorHarness;
  afterEach(async () => harness?.close());

  it("T-SET-01: a new scope gets one library, one folder per level with _srih-move, each held by its one group only", async () => {
    harness = await startConnectorHarness({ connector: { layout: layoutWithNewScope() } });
    const requestId = newRequestId("setup");
    const result = await harness.connector.setUpScopeFolders(harness.service(requestId), "placeholder-scope-c");

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.layoutVersion).toBe("1.1.0");
    expect(result.value.created.map((folder) => folder.sensitivity)).toEqual(["general", "sensitive", "restricted"]);
    expect(result.value.unchanged).toEqual([]);
    expect(result.value.drift).toEqual([]);

    const store = harness.store();
    const drives = [...store.drives.values()].filter((drive) => drive.name === "Placeholder scope C");
    expect(drives).toHaveLength(1);
    for (const folder of result.value.created) {
      expect(folder.driveId).toBe(drives[0].id);
      const stored = store.folders.get(folder.folderItemId);
      expect(stored?.permissions.map((permission) => [permission.groupId, permission.role])).toEqual([[`group-placeholder-scope-c-${folder.sensitivity}`, "write"]]);
      const staging = store.childrenOf(folder.driveId, folder.folderItemId).filter((child) => child.name === "_srih-move");
      expect(staging).toHaveLength(1);
    }
    // Every call was the service's, and only set-up operations (port contract, setUpScopeFolders).
    const setUpOperations = ["listDrives", "createLibrary", "listChildren", "createFolder", "listPermissions", "grantFolderPermission"];
    const entries = harness.log().filter((entry) => entry.requestId === requestId);
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.every((entry) => entry.tokenKind === "service" && setUpOperations.includes(entry.operation))).toBe(true);
    expect(entries.filter((entry) => entry.operation === "createLibrary")).toHaveLength(1);
  });

  it("T-SET-02: a second run creates nothing and writes no permission", async () => {
    harness = await startConnectorHarness({ connector: { layout: layoutWithNewScope() } });
    await harness.connector.setUpScopeFolders(harness.service(), "placeholder-scope-c");
    const secondId = newRequestId("setup");
    const second = await harness.connector.setUpScopeFolders(harness.service(secondId), "placeholder-scope-c");

    expect(second.status === "success" && second.value.created).toEqual([]);
    expect(second.status === "success" && second.value.unchanged.map((folder) => folder.sensitivity)).toEqual(["general", "sensitive", "restricted"]);
    expect(second.status === "success" && second.value.drift).toEqual([]);
    expect(harness.log().filter((entry) => entry.requestId === secondId && SET_UP_WRITES.has(entry.operation))).toEqual([]);
  });

  it("T-SET-03: a deleted folder is made again and reported; a folder held by another group is reported, its permission unchanged", async () => {
    harness = await startConnectorHarness();
    const store = harness.store();
    // Network General is deleted (with its staging folder); Network Sensitive is held by another group.
    store.folders.delete("folder-network-general-move");
    store.folders.delete("folder-network-general");
    const sensitive = store.folders.get("folder-network-sensitive");
    if (!sensitive) throw new Error("The seeded Network Sensitive folder is missing.");
    sensitive.permissions.splice(0, sensitive.permissions.length, { id: "perm-placeholder-other", role: "write", groupId: "group-placeholder-other" });

    const requestId = newRequestId("setup");
    const result = await harness.connector.setUpScopeFolders(harness.service(requestId), "network");

    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.created.map((folder) => folder.sensitivity)).toEqual(["general"]);
    expect(result.value.unchanged.map((folder) => folder.sensitivity)).toEqual(["sensitive", "restricted"]);
    expect(result.value.drift).toEqual(expect.arrayContaining([
      { kind: "folder_missing", folder: { scope: "network", sensitivity: "general" }, expected: "general", found: "none" },
      { kind: "group_differs", folder: { scope: "network", sensitivity: "sensitive" }, expected: "group-network-sensitive", found: "group-placeholder-other" },
    ]));
    expect(result.value.drift).toHaveLength(2);
    expect(sensitive.permissions).toEqual([{ id: "perm-placeholder-other", role: "write", groupId: "group-placeholder-other" }]);
    // The one write to a permission was for the new folder.
    const grants = harness.log().filter((entry) => entry.requestId === requestId && entry.operation === "grantFolderPermission");
    expect(grants).toHaveLength(1);
    expect(grants[0].itemId).toBe(result.value.created[0].folderItemId);
  });

  it("refuses a scope that is not in the layout setting with bad_data, and a signed-in user with forbidden", async () => {
    harness = await startConnectorHarness();
    const unknown = await harness.connector.setUpScopeFolders(harness.service(), "placeholder-unknown");
    expect(unknown.status === "failure" && [unknown.error.category, unknown.error.fieldName]).toEqual(["bad_data", "scope"]);
    const asUser = { identity: { kind: "signed-in" as const, reference: "SEED-USER-004" }, requestContext: { requestIdentifier: newRequestId() } };
    const refused = await harness.connector.setUpScopeFolders(asUser, "network");
    expect(refused.status === "failure" && refused.error.category).toBe("forbidden");
  });
});
