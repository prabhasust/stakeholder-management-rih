// T-CTR-01 (reply part) and T-ACC-03 (mock part): every route of the contract answers with a body that fits the one
// contract file, undeclared properties refused; no file has a permission of its own (FR-020, FR-022, FR-004,
// SIM-M365-01, SIM-MCK-13, NFR-INT-09, NFR-SEC-A10).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentsRun } from "../../mocks/document-store/server";
import { FOOTER } from "../helpers/documents-seed-files";
import { graphReplyProblems, startDocumentsMock, type GraphReply, type RunningDocumentsMock } from "../helpers/documents-mock-harness";

let running: RunningDocumentsMock;
let run: DocumentsRun;
const EXECUTIVE = "SEED-USER-004"; // both scopes, cleared to restricted

beforeAll(async () => {
  running = await startDocumentsMock();
  run = running.mock.createRun(EXECUTIVE);
});
afterAll(async () => { await running.close(); });

const asUser = (method: string, path: string, options?: Parameters<RunningDocumentsMock["send"]>[4]) => running.send(run.tokens[EXECUTIVE], "delegated", method, path, options);
const asService = (method: string, path: string, options?: Parameters<RunningDocumentsMock["send"]>[4]) => running.send(run.serviceToken, "application", method, path, options);

function expectFits(operationId: string, reply: GraphReply, status: number): void {
  expect(reply.status, `${operationId}: ${JSON.stringify(reply.body)}`).toBe(status);
  expect(graphReplyProblems(operationId, status, reply.body), operationId).toEqual([]);
}

async function folderId(scope: string, level: string): Promise<string> {
  const reply = await asUser("GET", `/v1.0/drives/drive-${scope}/items/root/children`);
  const folder = (reply.body as { value: Array<{ id: string; name: string }> }).value.find((item) => item.name === level);
  if (!folder) throw new Error(`no ${scope} ${level} folder`);
  return folder.id;
}

async function filesIn(scope: string, level: string): Promise<Array<{ id: string; name: string; file?: unknown }>> {
  const reply = await asUser("GET", `/v1.0/drives/drive-${scope}/items/${await folderId(scope, level)}/children`);
  return (reply.body as { value: Array<{ id: string; name: string; file?: unknown }> }).value.filter((item) => item.file !== undefined);
}

describe("T-CTR-01 (reply part) each route answers in the contract's shape", () => {
  it("listDrives, listChildren, getItem and getItemByPath", async () => {
    expectFits("listDrives", await asUser("GET", "/v1.0/sites/site-srih-hub/drives"), 200);
    expectFits("listChildren", await asUser("GET", "/v1.0/drives/drive-network/items/root/children"), 200);
    const general = await folderId("network", "general");
    expectFits("listChildren", await asUser("GET", `/v1.0/drives/drive-network/items/${general}/children?$top=2`), 200);
    const [file] = await filesIn("network", "general");
    expectFits("getItem", await asUser("GET", `/v1.0/drives/drive-network/items/${file.id}`), 200);
    expectFits("getItemByPath", await asUser("GET", `/v1.0/drives/drive-network/items/${general}:/${encodeURIComponent(file.name)}:`), 200);
  });

  it("getItemContent answers 302 once, and the address gives the file's bytes, which end with the footer", async () => {
    const [file] = await filesIn("network", "general");
    const redirect = await asUser("GET", `/v1.0/drives/drive-network/items/${file.id}/content`);
    expect(redirect.status).toBe(302);
    const location = String(redirect.headers.location);
    const content = await running.send(undefined, "delegated", "GET", location);
    expect(content.status).toBe(200);
    expect(content.bytes.toString("utf8").trimEnd().endsWith(FOOTER)).toBe(true);
    expect((await running.send(undefined, "delegated", "GET", location)).status).toBe(404);
  });

  it("uploadSmallFile, moveItem, copyItem and getCopyStatus", async () => {
    const sensitive = await folderId("network", "sensitive");
    const name = "0b5b1d0e-3a52-4a8e-9c3e-6a1b2f0c7d11--ops-test.txt";
    const uploaded = await asUser("PUT", `/v1.0/drives/drive-network/items/${sensitive}:/${name}:/content?@microsoft.graph.conflictBehavior=fail`, { bytes: Buffer.from("operations test\n") });
    expectFits("uploadSmallFile", uploaded, 201);
    const fileId = (uploaded.body as { id: string }).id;

    const restricted = await folderId("network", "restricted");
    expectFits("moveItem", await asUser("PATCH", `/v1.0/drives/drive-network/items/${fileId}`, { body: { parentReference: { id: restricted } } }), 200);

    const staging = (await asUser("GET", `/v1.0/drives/drive-retail-facing/items/${await folderId("retail-facing", "restricted")}/children`)).body as { value: Array<{ id: string; name: string }> };
    const stagingId = staging.value.find((item) => item.name === "_srih-move")?.id as string;
    const copy = await asUser("POST", `/v1.0/drives/drive-network/items/${fileId}/copy`, { body: { parentReference: { driveId: "drive-retail-facing", id: stagingId }, name } });
    expect(copy.status).toBe(202);
    const status = await running.send(undefined, "delegated", "GET", String(copy.headers.location));
    expectFits("getCopyStatus", status, 200);
    expect(status.body).toMatchObject({ status: "completed" });
  });

  it("updateListItemFields keeps the fields on the file and answers them back (convergence feedback 1, item 2)", async () => {
    const [file] = await filesIn("network", "general");
    const fields = { coverNote: "Synthetic cover note", pageCount: 2 };
    const reply = await asUser("PATCH", `/v1.0/drives/drive-network/items/${file.id}/listItem/fields`, { body: fields });
    expectFits("updateListItemFields", reply, 200);
    expect(reply.body).toEqual(fields);
    const refused = await asUser("PATCH", `/v1.0/drives/drive-network/items/${file.id}/listItem/fields`, { body: { coverNote: { nested: true } } });
    expectFits("updateListItemFields", refused, 400);
  });

  it("listPermissions and getDelta", async () => {
    expectFits("listPermissions", await asUser("GET", `/v1.0/drives/drive-network/items/${await folderId("network", "general")}/permissions`), 200);
    expectFits("getDelta", await asUser("GET", "/v1.0/drives/drive-network/root/delta"), 200);
  });

  it("createLibrary, createFolder and grantFolderPermission, as the service", async () => {
    expectFits("createLibrary", await asService("POST", "/v1.0/sites/site-srih-hub/lists", { body: { displayName: "Placeholder scope C", list: { template: "documentLibrary" } } }), 201);
    const folder = await asService("POST", "/v1.0/drives/drive-network/items/root/children", { body: { name: "ops-test-folder", folder: {}, "@microsoft.graph.conflictBehavior": "fail" } });
    expectFits("createFolder", folder, 201);
    const granted = await asService("POST", `/v1.0/drives/drive-network/items/${(folder.body as { id: string }).id}/invite`, {
      body: { recipients: [{ objectId: "group-network-general" }], roles: ["read"], requireSignIn: true, sendInvitation: false },
    });
    expectFits("grantFolderPermission", granted, 200);
  });

  it("answers an unknown item with the contract's 404 body", async () => {
    expectFits("getItem", await asUser("GET", "/v1.0/drives/drive-network/items/sim-NO-SUCH-ITEM"), 404);
  });
});

describe("T-ACC-03 (mock part) permissions sit on folders only", () => {
  async function expectNoFileHasItsOwnPermission(): Promise<void> {
    for (const scope of ["network", "retail-facing"]) {
      for (const level of ["general", "sensitive", "restricted"]) {
        const folder = await folderId(scope, level);
        const folderPermissions = (await asUser("GET", `/v1.0/drives/drive-${scope}/items/${folder}/permissions`)).body as { value: Array<{ roles: string[]; grantedToV2?: { group?: { id: string } } }> };
        // The folder's one group holds write; a reader group appears only for a persona the run makes read-only (DS-10).
        const writers = folderPermissions.value.filter((permission) => permission.roles.includes("write") || permission.roles.includes("owner"));
        expect(writers.map((permission) => permission.grantedToV2?.group?.id), `${scope} ${level}`).toEqual([`group-${scope}-${level}`]);
        for (const file of await filesIn(scope, level)) {
          const filePermissions = (await asUser("GET", `/v1.0/drives/drive-${scope}/items/${file.id}/permissions`)).body as { value: Array<{ inheritedFrom?: { id: string } }> };
          for (const permission of filePermissions.value) expect(permission.inheritedFrom?.id, file.name).toBe(folder);
        }
      }
    }
  }

  it("holds after the seed is loaded", async () => {
    await expectNoFileHasItsOwnPermission();
  });

  it("still holds after a store and a move", async () => {
    const general = await folderId("retail-facing", "general");
    const uploaded = await asUser("PUT", `/v1.0/drives/drive-retail-facing/items/${general}:/7d9c3a10-1f2e-4b5a-8c6d-0e1f2a3b4c5d--perm.txt:/content?@microsoft.graph.conflictBehavior=fail`, { bytes: Buffer.from("x") });
    await asUser("PATCH", `/v1.0/drives/drive-retail-facing/items/${(uploaded.body as { id: string }).id}`, { body: { parentReference: { id: await folderId("retail-facing", "sensitive") } } });
    await expectNoFileHasItsOwnPermission();
  });
});
