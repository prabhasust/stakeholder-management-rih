// T065 (T-SET-01 to T-SET-08, SC-005; FR-012, FR-031, FS-ACC-11, NFR-SEC-L01, NFR-RF-02): the access settings routes
// GET /api/v1/access/settings and PUT /api/v1/access/settings/{key}, through the backend over the real records mock.
// Every reply is checked against contracts/access-bff.openapi.yaml. A change applies on the next request; each saved
// change writes one `settings-change` entry (key and both SHA-256 value hashes) and sends one permission.change; an
// incomplete result is 422 naming the key with nothing saved; every caller without hub_administrator is 403, logged,
// access.denied; the self-grant and widening cases of T060 are 403 through the route. Synthetic data only.
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { RECORDS_SERVICE_WRITER_ID } from "../../mocks/shared/persona";
import { buildAccessEvents, type AccessEventFacts } from "../../services/bff/src/access/security-events";
import type { TestResponse } from "../helpers/identity-mock-harness";
import { validateSchema } from "../support/contract-validator";
import { fakeTokenFor, startAccessBackend, type AccessBackend } from "../support/access-backend";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";

const CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const userOf = (personaKey: string) => key.seededHubUsers.find((user) => user.personaKey === personaKey)!;
const administrator = userOf("hub-administrator");
const networkEngineer = userOf("network-planning-engineer");
// Hidden fields apply only to a user without the column profile (FR-010); the network data steward holds none.
const networkSteward = key.seededHubUsers.find((user) => user.personaKey === "data-steward" && user.scopes.includes("network"))!;
const notAdministrators = key.seededHubUsers.filter((user) => !user.roles.includes("hub_administrator"));

/** The scope group of the network team in the seeded settings (identity.hubGroupScopes). */
const NETWORK_SCOPE_GROUP = "0e5a1000-0000-5000-8000-5e85b7a10b63";
/** The group every seeded account holds; the administrator holds it too. */
const ALL_USERS_GROUP = "0e5a1000-0000-5000-8000-4d57f02b7d59";

type Settings = Record<string, unknown>;
interface SettingsView { state: string; settings: Settings; versions: Record<string, string>; problems: unknown[] }

let world: AccessBackend;
beforeAll(async () => { world = await startAccessBackend(); });
afterAll(async () => { await world.close(); });

const sha256 = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const bearerOf = (user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds">) => `Bearer ${fakeTokenFor(user)}`;

const getSettings = (user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds"> = administrator) =>
  world.backend.request("/api/v1/access/settings", { headers: { authorization: bearerOf(user) } });

// Every PUT carries a fresh Idempotency-Key, which the contract requires (BE-13, API-08); T-SET-10 repeats one.
const putSetting = (
  settingKey: string, value: unknown, version: string, user: Pick<SeededHubUserEntry, "hubUserId" | "groupIds"> = administrator,
  idempotencyKey: string = randomUUID(),
) =>
  world.backend.request(`/api/v1/access/settings/${settingKey}`, {
    method: "PUT",
    headers: { authorization: bearerOf(user), "content-type": "application/json", "if-match": version, "idempotency-key": idempotencyKey },
    body: JSON.stringify({ value }),
  });

async function currentView(): Promise<SettingsView> {
  const reply = await getSettings();
  expect(reply.status).toBe(200);
  return reply.json() as SettingsView;
}

/** Sets one key back to the value it had, so each test starts from the seeded settings. */
async function restore(settingKey: string, value: unknown): Promise<void> {
  const view = await currentView();
  const reply = await putSetting(settingKey, value, view.versions[settingKey]);
  expect(reply.status).toBe(200);
}

/** The network scope records the user is given back on an interaction list. */
async function networkInteractionsSeenBy(user: SeededHubUserEntry): Promise<number> {
  const listed = await world.recordsFor(user).list("interaction", { pageSize: 100 });
  expect(listed.status).toBe("success");
  return listed.status === "success" ? listed.value.records.filter((row) => row.scope === "network").length : -1;
}

describe("T-SET-01 GET as the administrator", () => {
  it("returns the seven settings, complete, with a version each, in a reply the contract accepts", async () => {
    const reply = await getSettings();
    expect(reply.status).toBe(200);
    expect(reply.headers["cache-control"]).toBe("no-store");
    const body = reply.json() as SettingsView;
    expect(validateSchema(CONTRACT, "AccessSettingsView", body)).toEqual([]);
    expect(body.state).toBe("complete");
    expect(body.problems).toEqual([]);
    expect(Object.keys(body.settings).sort()).toEqual(Object.keys(body.versions).sort());
    expect(Object.keys(body.settings)).toHaveLength(7);
  });
});

describe("T-SET-02 a change applies to the next request", () => {
  it("moving the network team's scope group to the other scope changes what a member of it sees", async () => {
    expect(await networkInteractionsSeenBy(networkEngineer)).toBeGreaterThan(0);
    const view = await currentView();
    const before = view.settings["identity.hubGroupScopes"] as Array<{ groupId: string; scope: string }>;
    const moved = before.map((entry) => entry.groupId === NETWORK_SCOPE_GROUP ? { ...entry, scope: "retail-facing" } : entry);

    const reply = await putSetting("identity.hubGroupScopes", moved, view.versions["identity.hubGroupScopes"]);
    expect(reply.status).toBe(200);
    const saved = reply.json();
    expect(validateSchema(CONTRACT, "SettingSaved", saved)).toEqual([]);
    expect(saved).toMatchObject({ key: "identity.hubGroupScopes", takesEffect: "next-request", logEntry: "written" });

    expect(await networkInteractionsSeenBy(networkEngineer)).toBe(0);
    await restore("identity.hubGroupScopes", before);
    expect(await networkInteractionsSeenBy(networkEngineer)).toBeGreaterThan(0);
  }, 60_000);

  it("adding a hidden field empties it on the very next request", async () => {
    const view = await currentView();
    const before = view.settings["access.hiddenFields"] as string[];
    expect(networkSteward.holdsColumnProfile).toBe(false);
    const listed = await world.recordsFor(networkSteward).list("interaction", { pageSize: 5 });
    expect(listed.status === "success" && listed.value.records.some((row) => typeof row.subject === "string")).toBe(true);

    const reply = await putSetting("access.hiddenFields", [...before, "interaction.subject"], view.versions["access.hiddenFields"]);
    expect(reply.status).toBe(200);
    const after = await world.recordsFor(networkSteward).list("interaction", { pageSize: 5 });
    expect(after.status).toBe("success");
    if (after.status === "success") for (const row of after.value.records) expect(row.subject ?? null).toBeNull();
    await restore("access.hiddenFields", before);
  }, 60_000);
});

describe("T-SET-03 each saved change is logged and sent once", () => {
  it("writes one settings-change entry with the key and both value hashes, and sends one permission.change", async () => {
    const view = await currentView();
    const before = view.settings["access.hiddenFields"] as string[];
    const proposed = [...before, "interaction.summary"];
    const eventsBefore = world.events.length;

    const reply = await putSetting("access.hiddenFields", proposed, view.versions["access.hiddenFields"]);
    expect(reply.status).toBe(200);
    const sent = world.events.slice(eventsBefore);
    expect(sent).toHaveLength(1);
    const [facts] = sent as [AccessEventFacts];
    expect(facts).toMatchObject({ actingUser: administrator.hubUserId, action: "settings-change", outcome: "allowed", door: "backend-for-frontend" });
    expect(buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type)).toEqual(["permission.change"]);

    const row = world.records.mock.readRow(world.records.run.runId, "srih_accesslogentries", facts.logEntryId);
    expect(row).toMatchObject({
      srih_action: "settings-change", srih_outcome: "allowed", srih_actinguser: administrator.hubUserId,
      srih_settingkey: "access.hiddenFields", srih_oldvaluehash: sha256(before), srih_newvaluehash: sha256(proposed),
    });
    expect(row?._createdby_value).toBe(RECORDS_SERVICE_WRITER_ID);
    await restore("access.hiddenFields", before);
  }, 60_000);
});

describe("T-SET-04 an incomplete result is 422 and nothing is saved", () => {
  it("refuses a roles row with no administrator mapping, and one clearances row with an owning-team gap", async () => {
    const view = await currentView();
    const roles = view.settings["identity.hubGroupRoles"] as Array<{ groupId: string; roles: string[] }>;
    const noAdministrator = roles.map((entry) => ({ ...entry, roles: entry.roles.filter((role) => role !== "hub_administrator") }));
    const clearances = view.settings["identity.hubGroupClearances"] as unknown[];

    for (const [settingKey, value] of [["identity.hubGroupRoles", noAdministrator], ["identity.hubGroupClearances", clearances.slice(1)]] as const) {
      const reply = await putSetting(settingKey, value, view.versions[settingKey]);
      expect(reply.status, settingKey).toBe(422);
      const problem = reply.json();
      expect(validateSchema(CONTRACT, "Problem", problem)).toEqual([]);
      expect(problem).toMatchObject({ type: "urn:srih:problem:incomplete_settings", field: settingKey });
    }
    expect((await currentView()).versions).toEqual(view.versions);
  }, 60_000);
});

describe("T-SET-05 every caller without hub_administrator is refused on both routes", () => {
  it("gives 403 not_allowed, one refused entry by the service identity and one access.denied, for GET and PUT", async () => {
    const view = await currentView();
    for (const user of notAdministrators) {
      for (const send of [() => getSettings(user), () => putSetting("access.ringFencedScopes", ["retail-facing"], view.versions["access.ringFencedScopes"], user)]) {
        const eventsBefore = world.events.length;
        const reply = await send();
        expect(reply.status, user.personaKey).toBe(403);
        expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
        expect(reply.text).not.toContain(NETWORK_SCOPE_GROUP);
        const sent = world.events.slice(eventsBefore);
        expect(sent, user.personaKey).toHaveLength(1);
        expect(buildAccessEvents(sent[0], new Date().toISOString()).map((built) => built.event.type)).toEqual(["access.denied"]);
        const row = world.records.mock.readRow(world.records.run.runId, "srih_accesslogentries", sent[0].logEntryId);
        expect(row).toMatchObject({ srih_actinguser: user.hubUserId, srih_outcome: "refused" });
      }
    }
    expect((await currentView()).versions).toEqual(view.versions);
  }, 120_000);
});

describe("T-SET-06 no other route returns a mapping row", () => {
  it("the administrator's own access reply names no group id", async () => {
    const view = await currentView();
    const groupIds = (view.settings["identity.hubGroupRoles"] as Array<{ groupId: string }>).map((entry) => entry.groupId);
    const reply = await world.backend.request("/api/v1/me/access", { headers: { authorization: bearerOf(administrator) } });
    expect(reply.status).toBe(200);
    for (const groupId of groupIds) expect(reply.text).not.toContain(groupId);
  });
});

describe("T-SET-07 self-grant and widening through the route (T060's cases)", () => {
  it("refuses mapping a group the administrator holds to a role they lack, logged, settings unchanged", async () => {
    const view = await currentView();
    const roles = view.settings["identity.hubGroupRoles"] as Array<{ groupId: string; roles: string[] }>;
    const selfGrant = [...roles, { groupId: ALL_USERS_GROUP, roles: ["engager"] }];
    const eventsBefore = world.events.length;
    const reply = await putSetting("identity.hubGroupRoles", selfGrant, view.versions["identity.hubGroupRoles"]);
    expect(reply.status).toBe(403);
    expect(world.events.slice(eventsBefore)).toHaveLength(1);
    expect((await currentView()).versions).toEqual(view.versions);
  });

  it("refuses an administrator who also holds a retail role removing the retail ring fence", async () => {
    const view = await currentView();
    const retailEngager = userOf("new-starter");
    const both = { hubUserId: administrator.hubUserId, groupIds: [...administrator.groupIds, ...retailEngager.groupIds] };
    const reply = await putSetting("access.ringFencedScopes", [], view.versions["access.ringFencedScopes"], both);
    expect(reply.status).toBe(403);
    expect((await currentView()).versions).toEqual(view.versions);
  });
});

describe("T-SET-08 input limits", () => {
  it("refuses a missing If-Match, an undeclared body property, an unknown key and a body over 4,000 characters", async () => {
    const view = await currentView();
    const version = view.versions["access.ringFencedScopes"];
    const send = (path: string, body: string, headers: Record<string, string> = { "if-match": version }) => world.backend.request(path, {
      method: "PUT", headers: { authorization: bearerOf(administrator), "content-type": "application/json", "idempotency-key": randomUUID(), ...headers }, body,
    });
    const path = "/api/v1/access/settings/access.ringFencedScopes";
    expect((await send(path, JSON.stringify({ value: ["retail-facing"] }), {})).status).toBe(400);
    expect((await send(path, JSON.stringify({ value: ["retail-facing"], role: "hub_administrator" }))).status).toBe(400);
    expect((await send("/api/v1/access/settings/not.a.key", JSON.stringify({ value: [] }))).status).toBe(400);
    expect((await send(path, JSON.stringify({ value: ["retail-facing"], padding: "x".repeat(4_000) }))).status).toBe(400);
    expect((await send(path, "{not json")).status).toBe(400);
    const noKey = await world.backend.request(path, {
      method: "PUT", headers: { authorization: bearerOf(administrator), "content-type": "application/json", "if-match": version },
      body: JSON.stringify({ value: ["retail-facing"] }),
    });
    expect(noKey.status).toBe(400);
    expect(JSON.stringify(noKey.json())).toContain("Idempotency-Key");
    const stale = await send(path, JSON.stringify({ value: ["retail-facing"] }), { "if-match": 'W/"1"' });
    expect(stale.status).toBe(409);
    expect((await currentView()).versions).toEqual(view.versions);
  });
});

// pr feedback 1 item 5 (SC-006): a change that fails to save leaves a `failed` entry after its `allowed` one, as a
// record change does (withChangeLogged), so the log never shows only an allowed change that did not happen.
describe("T-SET-09 a settings change that fails to save", () => {
  it("answers a stale If-Match 409 and writes the allowed entry then a failed entry for the same request", async () => {
    const view = await currentView();
    const entriesBefore = new Set(world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries").map((row) => String(row.srih_accesslogentryid)));
    const stale = await putSetting("access.ringFencedScopes", ["retail-facing"], 'W/"1"');
    expect(stale.status).toBe(409);
    expect(stale.json().type).toBe("urn:srih:problem:conflict");

    const requestId = stale.headers["x-request-id"];
    const written = world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries")
      .filter((row) => !entriesBefore.has(String(row.srih_accesslogentryid)) && row.srih_requestid === requestId);
    expect(written.map((row) => [row.srih_action, row.srih_outcome])).toEqual([["settings-change", "allowed"], ["settings-change", "failed"]]);
    expect(written.every((row) => row.srih_settingkey === "access.ringFencedScopes")).toBe(true);
    expect((await currentView()).versions).toEqual(view.versions);
  });
});

// BE-13, API-08 (contracts/access-bff.openapi.yaml IdempotencyKey): a repeat within 24 hours returns the first reply
// and is not logged twice.
describe("T-SET-10 a repeated Idempotency-Key", () => {
  it("returns the first reply again, saves nothing more and writes no second entry or event", async () => {
    const view = await currentView();
    const before = view.settings["access.ringFencedScopes"];
    const idempotencyKey = randomUUID();
    const first = await putSetting("access.ringFencedScopes", before, view.versions["access.ringFencedScopes"], administrator, idempotencyKey);
    expect(first.status).toBe(200);
    const versionsAfterFirst = (await currentView()).versions;
    const eventsAfterFirst = world.events.length;

    const repeat = await putSetting("access.ringFencedScopes", before, view.versions["access.ringFencedScopes"], administrator, idempotencyKey);
    expect(repeat.status).toBe(200);
    expect(repeat.json()).toEqual(first.json());
    expect((await currentView()).versions).toEqual(versionsAfterFirst);
    expect(world.events.length).toBe(eventsAfterFirst);
    const repeatEntries = world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries")
      .filter((row) => row.srih_requestid === repeat.headers["x-request-id"]);
    expect(repeatEntries).toEqual([]);
  });

  // pr feedback 2 item 1 and pr feedback 3 item 1 (FR-008, FR-015, P7): the repeat is decided against the current
  // settings first, before its input is checked. A caller the settings no longer allow is refused and logged as usual,
  // whatever the input; an allowed repeat whose input fails its check gets that 400, never the kept reply.
  it("refuses the repeat, logged once as refused, when the caller lost hub_administrator after the first reply", async () => {
    const view = await currentView();
    const scopes = view.settings["access.ringFencedScopes"];
    const idempotencyKey = randomUUID();
    const first = await putSetting("access.ringFencedScopes", scopes, view.versions["access.ringFencedScopes"], administrator, idempotencyKey);
    expect(first.status).toBe(200);

    await withAdministratorRoleRemoved(async () => {
      const eventsBefore = world.events.length;
      const repeat = await putSetting("access.ringFencedScopes", scopes, view.versions["access.ringFencedScopes"], administrator, idempotencyKey);
      expectOneRefusal(repeat, eventsBefore);
    });
  });

  it("refuses a repeat with no If-Match, logged once as refused, when the caller lost hub_administrator", async () => {
    const view = await currentView();
    const scopes = view.settings["access.ringFencedScopes"];
    const idempotencyKey = randomUUID();
    const first = await putSetting("access.ringFencedScopes", scopes, view.versions["access.ringFencedScopes"], administrator, idempotencyKey);
    expect(first.status).toBe(200);

    await withAdministratorRoleRemoved(async () => {
      const eventsBefore = world.events.length;
      const repeat = await putWithoutIfMatch("access.ringFencedScopes", scopes, idempotencyKey);
      expectOneRefusal(repeat, eventsBefore);
    });
  });

  it("answers an allowed repeat with no If-Match 400 naming If-Match, never the kept reply, and writes no entry", async () => {
    const view = await currentView();
    const scopes = view.settings["access.ringFencedScopes"];
    const idempotencyKey = randomUUID();
    const first = await putSetting("access.ringFencedScopes", scopes, view.versions["access.ringFencedScopes"], administrator, idempotencyKey);
    expect(first.status).toBe(200);

    const repeat = await putWithoutIfMatch("access.ringFencedScopes", scopes, idempotencyKey);

    expect(repeat.status).toBe(400);
    expect(repeat.json()).toMatchObject({ field: "If-Match" });
    expect(entriesOfReply(repeat)).toEqual([]);
  });
});

/** A PUT as the administrator with no If-Match header, the input check a repeat can fail. */
const putWithoutIfMatch = (settingKey: string, value: unknown, idempotencyKey: string) =>
  world.backend.request(`/api/v1/access/settings/${settingKey}`, {
    method: "PUT",
    headers: { authorization: bearerOf(administrator), "content-type": "application/json", "idempotency-key": idempotencyKey },
    body: JSON.stringify({ value }),
  });

/** The log entries written for one reply's request id. */
const entriesOfReply = (reply: TestResponse) =>
  world.records.mock.readRows(world.records.run.runId, "srih_accesslogentries").filter((row) => row.srih_requestid === reply.headers["x-request-id"]);

/**
 * Runs the steps with the administrator mapping moved to a group the administrator does not hold, so the settings stay
 * complete but the administrator holds no hub_administrator role; the mapping is put back afterwards.
 */
async function withAdministratorRoleRemoved(steps: () => Promise<void>): Promise<void> {
  const rolesText = (await storedSettingRows(world, administrator))["identity.hubGroupRoles"].value;
  const otherGroup = key.seededHubUsers.flatMap((user) => user.groupIds).find((groupId) => !administrator.groupIds.includes(groupId))!;
  const mappings = JSON.parse(rolesText) as Array<{ groupId: string; roles: string[] }>;
  const moved = [
    ...mappings.map((entry) => administrator.groupIds.includes(entry.groupId) ? { ...entry, roles: entry.roles.filter((role) => role !== "hub_administrator") } : entry),
    { groupId: otherGroup, roles: ["hub_administrator"] },
  ];
  await writeSettingRow(world, administrator, "identity.hubGroupRoles", JSON.stringify(moved));
  try {
    await steps();
  } finally {
    await writeSettingRow(world, administrator, "identity.hubGroupRoles", rolesText);
  }
}

/** The repeat was refused 403, logged once as a refused settings change, and sent one access.denied; no kept reply. */
function expectOneRefusal(repeat: TestResponse, eventsBefore: number): void {
  expect(repeat.status).toBe(403);
  expect(repeat.json().type).toBe("urn:srih:problem:not_allowed");
  expect(entriesOfReply(repeat).map((row) => [row.srih_action, row.srih_outcome, row.srih_actinguser]))
    .toEqual([["settings-change", "refused", administrator.hubUserId]]);
  const types = world.events.slice(eventsBefore).flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type));
  expect(types).toEqual(["access.denied"]);
}
