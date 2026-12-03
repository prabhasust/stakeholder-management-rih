// T-MCK-07 and the mock part of DS-01 to DS-10: each rule the documents mock applies, a grant and a refusal each
// (FR-022, FR-002, FR-004, SIM-MCK-16; data-model §5).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DocumentsRun } from "../../mocks/document-store/server";
import { startDocumentsMock, type RunningDocumentsMock } from "../helpers/documents-mock-harness";

let running: RunningDocumentsMock;
beforeAll(async () => { running = await startDocumentsMock(); });
afterAll(async () => { await running.close(); });

type Item = { id: string; name: string; file?: unknown; folder?: unknown };
const user = (run: DocumentsRun, persona: string) => (method: string, path: string, options?: Parameters<RunningDocumentsMock["send"]>[4]) =>
  running.send(run.tokens[persona], "delegated", method, path, options);

async function children(run: DocumentsRun, persona: string, drive: string, itemId: string): Promise<Item[]> {
  const reply = await user(run, persona)("GET", `/v1.0/drives/${drive}/items/${itemId}/children`);
  return reply.status === 200 ? (reply.body as { value: Item[] }).value : [];
}

async function folderId(run: DocumentsRun, scope: string, level: string): Promise<string> {
  // The executive opens every folder, so this finds the id without depending on the persona under test.
  const folder = (await children(run, "SEED-USER-004", `drive-${scope}`, "root")).find((item) => item.name === level);
  return folder?.id as string;
}

async function aFileIn(run: DocumentsRun, scope: string, level: string): Promise<Item> {
  const files = (await children(run, "SEED-USER-004", `drive-${scope}`, await folderId(run, scope, level))).filter((item) => item.file !== undefined);
  return files[0];
}

describe("DS-01 a user opens a folder only with its scope and a clearance at or above its level", () => {
  it("grants SEED-USER-001 (network, sensitive) the Network Sensitive folder", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    const reply = await user(run, "SEED-USER-001")("GET", `/v1.0/drives/drive-network/items/${await folderId(run, "network", "sensitive")}/children`);
    expect(reply.status).toBe(200);
  });

  it("refuses SEED-USER-001 the Network Restricted and the Retail-facing General folders with 404", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    for (const [scope, level] of [["network", "restricted"], ["retail-facing", "general"]]) {
      const reply = await user(run, "SEED-USER-001")("GET", `/v1.0/drives/drive-${scope}/items/${await folderId(run, scope, level)}/children`);
      expect(reply.status, `${scope} ${level}`).toBe(404);
    }
  });
});

describe("DS-02 a file has no permission of its own", () => {
  it("refuses invite on a file with 400 and changes nothing, and accepts it on a folder from the service", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const file = await aFileIn(run, "network", "general");
    const before = await user(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-network/items/${file.id}/permissions`);
    const body = { recipients: [{ objectId: "group-network-general" }], roles: ["write"], requireSignIn: true, sendInvitation: false };
    const refused = await running.send(run.serviceToken, "application", "POST", `/v1.0/drives/drive-network/items/${file.id}/invite`, { body });
    expect(refused.status).toBe(400);
    expect((refused.body as { error: { code: string } }).error.code).toBe("invalidRequest");
    expect((await user(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-network/items/${file.id}/permissions`)).body).toEqual(before.body);
    const folder = await folderId(run, "network", "general");
    expect((await running.send(run.serviceToken, "application", "POST", `/v1.0/drives/drive-network/items/${folder}/invite`, { body })).status).toBe(200);
  });
});

describe("DS-06 and DS-10 a DELETE needs a user who holds write in the item's folder", () => {
  it("removes the item for a user who holds write there", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const file = await aFileIn(run, "network", "general");
    expect((await user(run, "SEED-USER-004")("DELETE", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(204);
    expect((await user(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(404);
  });

  it("refuses a user who holds read only in the folder (readOnlyPersonas) with 403, and the item is unchanged", async () => {
    const run = running.mock.createRun("SEED-USER-001", { readOnlyPersonas: { "SEED-USER-001": ["network/general"] } });
    const file = await aFileIn(run, "network", "general");
    const refused = await user(run, "SEED-USER-001")("DELETE", `/v1.0/drives/drive-network/items/${file.id}`);
    expect(refused.status).toBe(403);
    expect((refused.body as { error: { code: string } }).error.code).toBe("accessDenied");
    expect((await user(run, "SEED-USER-001")("GET", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(200);
  });

  it("refuses MOCK-READONLY-PERSONA everywhere it may open", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const file = await aFileIn(run, "network", "general");
    const refused = await user(run, "MOCK-READONLY-PERSONA")("DELETE", `/v1.0/drives/drive-network/items/${file.id}`);
    expect(refused.status).toBe(403);
    expect((await user(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(200);
  });

  it("refuses a DELETE with the service token with 403 accessDenied, and the item is unchanged", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const file = await aFileIn(run, "network", "general");
    const refused = await running.send(run.serviceToken, "application", "DELETE", `/v1.0/drives/drive-network/items/${file.id}`);
    expect(refused.status).toBe(403);
    expect((refused.body as { error: { code: string } }).error.code).toBe("accessDenied");
    expect((await user(run, "SEED-USER-004")("GET", `/v1.0/drives/drive-network/items/${file.id}`)).status).toBe(200);
  });

  it("shows the reader group with role read on the folder, and puts that group in the read-only user's groups", async () => {
    const run = running.mock.createRun("SEED-USER-001", { readOnlyPersonas: { "SEED-USER-001": ["network/general"] } });
    const reply = await user(run, "SEED-USER-001")("GET", `/v1.0/drives/drive-network/items/${await folderId(run, "network", "general")}/permissions`);
    const permissions = (reply.body as { value: Array<{ roles: string[]; grantedToV2?: { group?: { id: string } } }> }).value;
    const reader = permissions.find((permission) => permission.roles.includes("read"));
    expect(reader?.grantedToV2?.group?.id).toBe("group-network-general-readers");
    expect(run.groups["SEED-USER-001"]).toContain("group-network-general-readers");
    expect(run.groups["SEED-USER-001"]).not.toContain("group-network-general");
  });
});

describe("DS-07 the mock lists _srih-move items, as SharePoint does", () => {
  it("lists the staging sub-folder among a folder's children", async () => {
    const run = running.mock.createRun("SEED-USER-004");
    const names = (await children(run, "SEED-USER-004", "drive-network", await folderId(run, "network", "general"))).map((item) => item.name);
    expect(names).toContain("_srih-move");
  });
});

describe("DS-09 a hidden item and a missing item get the same 404", () => {
  it("gives SEED-USER-001 the same code and message for a Restricted file and for an id that does not exist", async () => {
    const run = running.mock.createRun("SEED-USER-001");
    const hidden = await aFileIn(run, "network", "restricted");
    const hiddenReply = await user(run, "SEED-USER-001")("GET", `/v1.0/drives/drive-network/items/${hidden.id}`);
    const missingReply = await user(run, "SEED-USER-001")("GET", "/v1.0/drives/drive-network/items/sim-NO-SUCH-ITEM");
    expect(hiddenReply.status).toBe(404);
    expect(missingReply.status).toBe(404);
    const strip = (body: unknown) => ({ code: (body as { error: { code: string } }).error.code, message: (body as { error: { message: string } }).error.message });
    expect(strip(hiddenReply.body)).toEqual(strip(missingReply.body));
    expect(strip(hiddenReply.body).code).toBe("itemNotFound");
  });
});
