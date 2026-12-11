// F-024 T063 (TS-12 read part; FR-008, FR-025, SC-006): the document settings door, through the started system.
// - Every user whose roles give configuration `view` (every role, FR-006 of F-006) gets the three settings as
//   `{value, version}`, read fresh on each call; a signed-in user with no role is refused 403.
// - A missing row gives `{value: null, version: null}` for that setting.
// - Topics are not a document setting: the upload form reads them from F-014's reference door (`topic` list).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { hubRowId } from "../../data/synthetic/hub-records";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { documentContractErrors, documentDoors, documentLayout } from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const settingsAs = async (hubUserId: string) => documentDoors.settings(system, await system.tokenFor(hubUserId));

/** One seeded user for each distinct set of roles, so every role is asked once. */
function oneUserPerRoleSet(): Array<{ hubUserId: string; roles: string[] }> {
  const seen = new Map<string, { hubUserId: string; roles: string[] }>();
  for (const user of seededUsers()) {
    const key = [...user.roles].sort().join();
    if (!seen.has(key)) seen.set(key, { hubUserId: user.hubUserId, roles: [...user.roles] });
  }
  return [...seen.values()];
}

describe("TS-12 reading the document settings (FR-008)", () => {
  it("fr_008 every role gets the three settings as value and version; a user with no role gets 403", async () => {
    const users = oneUserPerRoleSet();
    expect(users.some((user) => user.roles.length === 0)).toBe(true);
    for (const { hubUserId, roles } of users) {
      const reply = await settingsAs(hubUserId);
      if (roles.length === 0) {
        expect(reply.status, hubUserId).toBe(403);
        continue;
      }
      expect(reply.status, `${roles.join()}: ${reply.text.slice(0, 200)}`).toBe(200);
      expect(documentContractErrors("DocumentSettingsView", reply.body), roles.join()).toEqual([]);
      for (const slot of ["types", "allowedFileTypes", "retentionMapping"]) {
        expect(reply.body[slot].value, `${roles.join()} ${slot}`).not.toBeNull();
        expect(reply.body[slot].version, `${roles.join()} ${slot}`).toEqual(expect.any(String));
      }
    }
  });

  it("fr_008 the stored values are returned as they are", async () => {
    const reply = await settingsAs(seededUsers().find((user) => user.roles.includes("se_lead"))!.hubUserId);
    const stored = Object.fromEntries(documentLayout().settingsRows.map((row) => [row.key, JSON.parse(row.value)]));
    expect(reply.body.types.value).toEqual(stored["documents.types"]);
    expect(reply.body.allowedFileTypes.value).toEqual(stored["documents.allowedFileTypes"]);
    expect(reply.body.retentionMapping.value).toEqual(stored["documents.retentionMapping"]);
  });

  it("fr_008 a missing row is value null and version null, and is read fresh on the next call", async () => {
    const lead = seededUsers().find((user) => user.roles.includes("se_lead"))!.hubUserId;
    const mapping = documentLayout().settingsRows.find((row) => row.key === "documents.retentionMapping")!;
    system.records.removeRow("srih_settings", hubRowId("setting", mapping.number));
    try {
      const reply = await settingsAs(lead);
      expect(reply.status, reply.text.slice(0, 200)).toBe(200);
      expect(reply.body.retentionMapping).toEqual({ value: null, version: null });
      expect(reply.body.types.value).not.toBeNull();
    } finally {
      system.records.reset();
    }
    const again = await settingsAs(lead);
    expect(again.body.retentionMapping.value).not.toBeNull();
  });
});

describe("TS-12 topics come from F-014's reference door (FR-007)", () => {
  it("fr_007 the settings hold no topics, and the topic list answers through the reference door", async () => {
    const lead = seededUsers().find((user) => user.roles.includes("se_lead"))!.hubUserId;
    const settings = await settingsAs(lead);
    expect(Object.keys(settings.body).sort()).toEqual(["allowedFileTypes", "retentionMapping", "types"]);
    const topics = await callBackend(system, await system.tokenFor(lead), "GET", "/api/v1/register/reference-values/topic");
    expect(topics.status, topics.text.slice(0, 200)).toBe(200);
  });
});
