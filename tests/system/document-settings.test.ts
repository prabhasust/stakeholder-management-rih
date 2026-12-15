// F-024 T077 (TS-12 settings part; FR-008, FS-ADM-01, FS-ADM-02, SC-006): the hub administrator changes the document
// settings through `changeDocumentSetting`, with no code release, through the started system.
// - Each change applies to the very next upload: a type added, a type retired, an extension added, a mapping changed.
// - Every other persona gets 403 and the stored rows are unchanged.
// - If-Match is the row's version, or `new` when there is no row yet; anything else is 412 and nothing changes.
// - `setting_invalid` for a removed code, a repeated code, editInMicrosoft365 on pdf, a retention label not on F-008's
//   list and each deny-listed extension; `documents.other` is 400 `setting_invalid` on the key, before any row is read.
// - Topics are F-014 reference values: the hub administrator adds one and the next upload may use it; every other
//   persona is refused 403 and the topic list is unchanged.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hubRowId } from "../../data/synthetic/hub-records";
import { DENIED_EXTENSIONS } from "../../services/bff/src/documents/document-settings";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentContractErrors, documentDoors, documentLayout, storedState, uploadBodyOf, uploadCase, useDocumentConfiguration, userOf,
} from "../support/document-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(5_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type SlotName = "types" | "allowedFileTypes" | "retentionMapping";
const SLOT_OF_KEY: Record<string, SlotName> = {
  "documents.types": "types", "documents.allowedFileTypes": "allowedFileTypes", "documents.retentionMapping": "retentionMapping",
};
const NON_ADMIN_PERSONAS = ["lead", "steward", "engagerOwner", "engagerGeneral", "retailEngager", "retailOwner", "execFull", "approver"];

const adminToken = () => system.tokenFor(userOf("admin"));

/** A setting value as the tests read it: each key's one list. */
interface SettingValue {
  types: Array<{ code: string; name: string; active: boolean }>;
  fileTypes: Array<{ extension: string; name: string; active: boolean; editInMicrosoft365: boolean }>;
  mappings: Array<{ parentTable: string; retentionLabelName: string }>;
}

/** The stored value and version of one setting, as the settings door gives them. */
async function current(key: string): Promise<{ value: SettingValue; version: string }> {
  const reply = await documentDoors.settings(system, await adminToken());
  return reply.body[SLOT_OF_KEY[key]];
}

/** The hub administrator changes one setting on its current version. */
async function changeAsAdmin(key: string, value: unknown): Promise<DoorReply> {
  const { version } = await current(key);
  return documentDoors.changeSetting(system, await adminToken(), key, value, { version: version ?? "new" });
}

async function uploadAsLead(caseId: string, overrides: Record<string, unknown> = {}): Promise<DoorReply> {
  return documentDoors.upload(system, await system.tokenFor(userOf("lead")), uploadBodyOf(uploadCase(caseId), overrides));
}

function expectSettingInvalid(reply: DoorReply, field: "value" | "key", label: string): void {
  expect(reply.status, `${label}: ${reply.text.slice(0, 300)}`).toBe(400);
  expect(reply.body.field, label).toBe(field);
  expect(reply.body.detail, label).toMatch(/^That setting isn't valid: .+\. Nothing was changed\.$/);
}

describe("TS-12 the hub administrator's change applies to the next upload (FR-008, SC-006)", () => {
  it("fr_008 a type added is accepted by the next upload, and the reply is the settings as they are now", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const before = await uploadAsLead("UPL-TXT-OK", { documentType: "meeting-record" });
    expect(before.status, before.text.slice(0, 300)).toBe(400);
    const { value } = await current("documents.types");
    const reply = await changeAsAdmin("documents.types", { types: [...value.types, { code: "meeting-record", name: "Meeting record", active: true }] });
    expect(reply.status, reply.text.slice(0, 300)).toBe(200);
    expect(documentContractErrors("DocumentSettingsView", reply.body)).toEqual([]);
    expect(reply.body.types.value.types.map((type: { code: string }) => type.code)).toContain("meeting-record");
    const after = await uploadAsLead("UPL-TXT-OK", { documentType: "meeting-record" });
    expect(after.status, after.text.slice(0, 300)).toBe(201);
  });

  it("fr_008 a type retired is refused for the next upload as retired_value", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const { value } = await current("documents.types");
    const retired = value.types.map((type: { code: string }) => (type.code === "formal-letter" ? { ...type, active: false } : type));
    expect((await changeAsAdmin("documents.types", { types: retired })).status).toBe(200);
    const reply = await uploadAsLead("UPL-DOCX-OK");
    expect(reply.status, reply.text.slice(0, 300)).toBe(400);
    expect(reply.body.field).toBe("documentType");
    expect(reply.body.detail).toBe("That document type is no longer in use. Choose another.");
  });

  it("fr_008 an extension added is accepted by the next upload", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    expect((await uploadAsLead("UPL-TYPE-NOT-ALLOWED")).status).toBe(400);
    const { value } = await current("documents.allowedFileTypes");
    const added = { fileTypes: [...value.fileTypes, { extension: "csv", name: "Comma-separated values", active: true, editInMicrosoft365: false }] };
    expect((await changeAsAdmin("documents.allowedFileTypes", added)).status).toBe(200);
    const reply = await uploadAsLead("UPL-TYPE-NOT-ALLOWED");
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
  });

  it("fr_008 a mapping taken out refuses the next upload to that kind, and put back accepts it", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const { value } = await current("documents.retentionMapping");
    const withoutInteraction = { mappings: value.mappings.filter((mapping: { parentTable: string }) => mapping.parentTable !== "interaction") };
    expect((await changeAsAdmin("documents.retentionMapping", withoutInteraction)).status).toBe(200);
    const refused = await uploadAsLead("UPL-PDF-OK");
    expect(refused.status, refused.text.slice(0, 300)).toBe(400);
    expect(refused.body.field).toBe("parentTable");
    expect((await changeAsAdmin("documents.retentionMapping", value)).status).toBe(200);
    const stored = await uploadAsLead("UPL-PDF-OK");
    expect(stored.status, stored.text.slice(0, 300)).toBe(201);
  });
});

describe("TS-12 only the hub administrator may change a setting (FR-008, FS-ADM-01)", () => {
  it.each(NON_ADMIN_PERSONAS.map((persona) => [persona]))("fr_008 %s gets 403 for each key and nothing changes", async (persona) => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const token = await system.tokenFor(userOf(persona));
    for (const key of Object.keys(SLOT_OF_KEY)) {
      const { value, version } = await current(key);
      const before = storedState(system);
      const reply = await documentDoors.changeSetting(system, token, key, value, { version });
      expect(reply.status, `${persona} ${key}: ${reply.text.slice(0, 200)}`).toBe(403);
      expect(storedState(system), `${persona} ${key}`).toBe(before);
    }
  });
});

describe("TS-12 If-Match on a setting (FR-008)", () => {
  it("fr_008 the first write uses new; new on a row that exists, and an old version, are 412 with nothing changed", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const { value, version } = await current("documents.types");
    const typesRow = documentLayout().settingsRows.find((row) => row.key === "documents.types")!;

    const before = storedState(system);
    const newOnExisting = await documentDoors.changeSetting(system, await adminToken(), "documents.types", value, { version: "new" });
    expect(newOnExisting.status, newOnExisting.text.slice(0, 200)).toBe(412);
    expect(storedState(system)).toBe(before);

    expect((await documentDoors.changeSetting(system, await adminToken(), "documents.types", value, { version })).status).toBe(200);
    const stale = await documentDoors.changeSetting(system, await adminToken(), "documents.types", value, { version });
    expect(stale.status, stale.text.slice(0, 200)).toBe(412);

    system.records.removeRow("srih_settings", hubRowId("setting", typesRow.number));
    const first = await documentDoors.changeSetting(system, await adminToken(), "documents.types", value, { version: "new" });
    expect(first.status, first.text.slice(0, 200)).toBe(200);
    expect(first.body.types.value).toEqual(value);
    expect(first.body.types.version).toEqual(expect.any(String));
    system.records.reset();
  });
});

describe("TS-12 a setting that breaks the rules is setting_invalid and nothing changes (FR-008, FS-ADM-02)", () => {
  it("fr_008 a removed code, a repeated code, editInMicrosoft365 on pdf and a label not on F-008's list", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const types = (await current("documents.types")).value.types;
    const fileTypes = (await current("documents.allowedFileTypes")).value.fileTypes;
    const mappings = (await current("documents.retentionMapping")).value.mappings;
    const cases: Array<[string, string, unknown]> = [
      ["removed code", "documents.types", { types: types.slice(1) }],
      ["repeated code", "documents.types", { types: [...types, { ...types[0], name: "Again" }] }],
      ["edit in Microsoft 365 on pdf", "documents.allowedFileTypes", {
        fileTypes: fileTypes.map((type: { extension: string }) => (type.extension === "pdf" ? { ...type, editInMicrosoft365: true } : type)),
      }],
      ["label not on the list", "documents.retentionMapping", { mappings: [...mappings.slice(1), { ...mappings[0], retentionLabelName: "Not a configured label" }] }],
    ];
    for (const [label, key, value] of cases) {
      const before = storedState(system);
      expectSettingInvalid(await changeAsAdmin(key, value), "value", label);
      expect(storedState(system), label).toBe(before);
    }
  });

  it.each(DENIED_EXTENSIONS.map((extension) => [extension]))("fr_008 the deny-listed %s is refused, active or not", async (extension) => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const fileTypes = (await current("documents.allowedFileTypes")).value.fileTypes;
    for (const active of [true, false]) {
      const before = storedState(system);
      const reply = await changeAsAdmin("documents.allowedFileTypes", { fileTypes: [...fileTypes, { extension, name: "Not allowed", active, editInMicrosoft365: false }] });
      expectSettingInvalid(reply, "value", `${extension} active ${active}`);
      expect(storedState(system)).toBe(before);
    }
  });

  it("fr_008 documents.other is setting_invalid on the key, with no row read and nothing changed", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const before = storedState(system);
    const reply = await documentDoors.changeSetting(system, await adminToken(), "documents.other", { types: [] }, { version: "new" });
    expectSettingInvalid(reply, "key", "documents.other");
    expect(storedState(system)).toBe(before);
    expect(system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId)).toEqual([]);
  });
});

describe("TS-12 topics are changed through F-014's reference door (FR-008, SC-006)", () => {
  const topicList = async () => {
    const reply = await callBackend(system, await adminToken(), "GET", "/api/v1/register/reference-values/topic?includeRetired=true&pageSize=100");
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    return reply.body.values as Array<{ id: string; name: string }>;
  };
  const addTopic = async (token: string, name: string) => callBackend(system, token, "POST", "/api/v1/register/reference-values/topic", {
    body: { name }, headers: { "idempotency-key": randomUUID() },
  });

  it("fr_008 a topic the hub administrator adds is accepted by the next upload", async () => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const name = `Synthetic topic ${randomUUID().slice(0, 6)}`;
    const added = await addTopic(await adminToken(), name);
    expect(added.status, added.text.slice(0, 200)).toBe(201);
    const topic = (await topicList()).find((value) => value.name === name);
    expect(topic).toBeDefined();
    const reply = await uploadAsLead("UPL-XLSX-OK", { topics: [topic!.id] });
    expect(reply.status, reply.text.slice(0, 300)).toBe(201);
  });

  it.each(NON_ADMIN_PERSONAS.map((persona) => [persona]))("fr_008 %s may not add a topic, and the list is unchanged", async (persona) => {
    await useDocumentConfiguration(system, "SET-SYNTHETIC");
    const before = await topicList();
    const reply = await addTopic(await system.tokenFor(userOf(persona)), `Synthetic topic ${randomUUID().slice(0, 6)}`);
    expect(reply.status, `${persona}: ${reply.text.slice(0, 200)}`).toBe(403);
    expect(await topicList()).toEqual(before);
  });
});
