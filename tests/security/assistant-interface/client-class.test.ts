// T015 (F-029; FR-005, FR-010, FR-023, SC-013, NFR-SEC-A01, NFR-SEC-A03, NFR-SEC-A04, NFR-SEC-L01, SIM-CON-04, SIM-CON-06):
// the client class step (IFC-04, CR-F029-03). A token's `azp` says which client it was issued to. Only the hub's own
// clients may use the hub's routes; an assistant client (listed or not) may use the interface and nothing else.
//   T-AUTH-04 an assistant token on every other route                T-AUTH-05 a token with no client, on every route
//   T-AUTH-06 the approved list is reviewed configuration            T-AUTH-07 a hub or Power App token on the interface
//   T-AUTH-08 the two health routes are not covered                  T-FLT-03  the per-address limit runs first
// The server runs in this process against the real records mock (as the other route suites do): the claims are fake, the
// store and the access rules are not. Expected statuses come from the answer key's `T-C18-REFUSE`, never from the code.
// Synthetic data only.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../../connectors/assistant/index";
import { SERVED_CONTRACTS } from "../../../scripts/local-system/served-contracts";
import { parseEnvironmentProfile } from "../../../services/bff/src/config/environment-profile";
import type { AuthLogEntry } from "../../../services/bff/src/logging/auth-log";
import { startBackendForTest } from "../../helpers/backend-harness";
import { assistantKey } from "../../helpers/assistant-key";
import { stubCaptureClient } from "../../helpers/ai-capture-connector";
import { loadContractFile, operationsOf } from "../../helpers/openapi-refs";
import { startAccessBackend, fakeTokenFor, type AccessBackend } from "../../support/access-backend";
import { createFakePort, createHarness, settingsFixture } from "../../support/elevation-fixtures";
import { createInMemorySecurityEventOutbox } from "../../support/in-memory-elevation-store";
import { seededUsersWithGroups } from "../../support/seeded-access-settings";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- the test changes nested fixture fields

const WEB_CLIENT = "00000000-0000-4000-8000-0000000000a1";
const APPROVED_ASSISTANT = "00000000-0000-4000-8000-0000000000c1";
const SECOND_APPROVED_ASSISTANT = "00000000-0000-4000-8000-0000000000c2";
const UNLISTED_ASSISTANT = "00000000-0000-4000-8000-0000000000c8";
const POWER_APP_CLIENT = "srih-sim-power-app";
const INTERFACE_BASE = "/api/v1/assistant-interface/";
const RECORDS_CONTRACT = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

const user = () => seededUsersWithGroups().find((candidate) => candidate.roles.includes("engager") && candidate.groupIds.length > 0)!;

/** The profile as a 1.5.0 profile: the web client is the hub's one client, and two assistants are approved. */
function toProfile150(profile: Json): void {
  profile.schemaVersion = "1.5.0";
  profile.identity.hubClientIds = [WEB_CLIENT];
  profile.assistantInterface = {
    approvedAssistants: [
      { clientId: APPROVED_ASSISTANT, name: "assistant-client-mock-a" },
      { clientId: SECOND_APPROVED_ASSISTANT, name: "assistant-client-mock-b" },
    ],
  };
}

/** The assistant as the interface will call it: a stub conversation client whose every call is kept. */
function assistantStandIn() {
  const stub = stubCaptureClient("");
  const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
  return { services: { connector, assistantTokenFor: () => "test-only-assistant-token" }, calls: stub.calls };
}

/** The status each refusal case must give, from the answer key's `T-C18-REFUSE` (read from the first CON-18 entry that has it). */
function keyedRefusals(): Record<string, number> {
  for (const entry of assistantKey().entries) {
    const test = entry.connectorTests.find((candidate) => candidate.testId === "T-C18-REFUSE");
    const refusals = (Object.values(test?.expectedByUser ?? {})[0] as { refusals?: Record<string, number> } | undefined)?.refusals;
    if (refusals) return refusals;
  }
  throw new Error("The answer key has no T-C18-REFUSE refusals.");
}

interface Route { method: string; path: string }

/** A path with its parameters filled: the table and kind names the server's patterns need, and a new id for the rest. */
const NAMED_VALUES: Record<string, string> = { table: "person", kind: "people" };
const withValues = (path: string) => path.replace(/\{([^}]+)\}/g, (_match, name: string) => NAMED_VALUES[name] ?? randomUUID());

/**
 * The BFF's route table, as the served contracts list it: every operation of every backend contract under `/api/`, and
 * the elevation routes that are served under `/bff`. The interface and the two health routes are the exemptions.
 */
function coveredRoutes(): Route[] {
  const routes: Route[] = [];
  for (const contract of SERVED_CONTRACTS.filter((entry) => entry.servedBy === "backend")) {
    for (const { method, path } of operationsOf(loadContractFile(contract.path))) {
      if (path.startsWith(INTERFACE_BASE)) continue;
      if (path.startsWith("/api/")) routes.push({ method, path: withValues(path) });
      else if (path.startsWith("/v1/")) routes.push({ method, path: `/bff${withValues(path)}` });
    }
  }
  return routes;
}

/** The two interface routes (contracts/assistant-interface.openapi.yaml). */
const INTERFACE_ROUTES: Route[] = [
  { method: "POST", path: `${INTERFACE_BASE}questions` },
  { method: "GET", path: `${INTERFACE_BASE}operations` },
];

/** The elevation route this test names by its concrete path (server.ts, the elevation authenticator). */
const ELEVATION_ROUTE: Route = { method: "POST", path: "/bff/v1/elevation-requests" };
/** A register write route, named by its concrete path. */
const REGISTER_WRITE_ROUTE: Route = { method: "POST", path: "/api/v1/register/people" };

/** Every business row of the records mock, as stored. The access log is left out: a refusal is written there. */
function businessRows(world: AccessBackend): string {
  const contract = loadContractFile(RECORDS_CONTRACT) as Json;
  const entitySets = Object.keys(contract.components.schemas.Record["x-schema-by-entity-set"] as Record<string, string>);
  return JSON.stringify(entitySets.map((set) => world.records.mock.readRows(world.records.run.runId, set)));
}

let world: AccessBackend;
let assistant: ReturnType<typeof assistantStandIn>;

const send = (route: Route, token: string | undefined, extra: { requestId?: string; headers?: Record<string, string>; body?: string } = {}) =>
  world.backend.request(route.path, {
    method: route.method,
    // The job-control relay checks its Idempotency-Key before the token, so a well-formed one is sent to reach the token step.
    headers: { "idempotency-key": randomUUID(), ...(token ? { authorization: `Bearer ${token}` } : {}), ...(extra.requestId ? { "x-request-id": extra.requestId } : {}), ...extra.headers },
    body: extra.body,
  });

/** The token of the seeded user, issued to one client; no client at all when `client` is left out. */
const tokenOf = (client?: string) => fakeTokenFor(user(), client === undefined ? {} : { azp: client });

/** The refusal entries written for one request. */
const entriesOf = (requestId: string): AuthLogEntry[] => world.backend.log.entries.filter((entry) => entry.requestId === requestId);

beforeAll(async () => {
  assistant = assistantStandIn();
  const harness = createHarness();
  world = await startAccessBackend({
    changeProfile: toProfile150,
    serverOptions: {
      assistant: assistant.services,
      securityEvents: createInMemorySecurityEventOutbox(),
      powerAppClientIds: [POWER_APP_CLIENT],
      elevation: { ...harness.deps, port: createFakePort(), settings: { ...settingsFixture, elevationRetentionYears: 7 } },
    },
  });
}, 120_000);
afterAll(async () => { await world?.close(); });

describe("the route table this test covers", () => {
  it("holds the many routes of the served contracts, a register write route and the elevation route, each in the server's table", async () => {
    const routes = coveredRoutes();
    expect(routes.length).toBeGreaterThan(50);
    for (const named of [REGISTER_WRITE_ROUTE, ELEVATION_ROUTE]) {
      expect(routes.some((route) => route.method === named.method && route.path.replace(/[0-9a-f-]{36}/g, "{id}") === named.path.replace(/[0-9a-f-]{36}/g, "{id}")), `${named.method} ${named.path} is not in the contracts`).toBe(true);
      // A route the server does not have answers 404 before any token is read; one it has asks for the token.
      expect((await send(named, undefined)).status, `${named.method} ${named.path} is not in the server's route table`).not.toBe(404);
    }
  });

  it("a route that answers 404 with no token is not in the table: it must be on the list of exemptions, or this fails", async () => {
    const notInTable: string[] = [];
    for (const route of coveredRoutes()) {
      if ((await send(route, undefined)).status === 404) notInTable.push(`${route.method} ${route.path}`);
    }
    expect(notInTable.map((entry) => entry.replace(/[0-9a-f-]{36}/g, "{id}"))).toEqual([]);
  }, 180_000);
});

describe("T-AUTH-04 [FR-023, SC-013] an assistant client's token is refused on every route outside the interface", () => {
  it.each([["listed", APPROVED_ASSISTANT], ["unlisted", UNLISTED_ASSISTANT]])(
    "a %s assistant token: 403 not_allowed, one refusal entry, no business row changed, nothing sent to the assistant", async (_name, client) => {
      const expectedStatus = keyedRefusals()["unlisted-assistant"];
      const rowsBefore = businessRows(world);
      const callsBefore = assistant.calls.length;
      let casesRun = 0;
      const wrong: string[] = [];
      for (const route of [...coveredRoutes(), REGISTER_WRITE_ROUTE, ELEVATION_ROUTE]) {
        const requestId = randomUUID();
        const reply = await send(route, tokenOf(client), { requestId });
        const entries = entriesOf(requestId);
        casesRun += 1;
        // The elevation routes have their own authenticator, which gives no caller; the router then answers as for an unknown caller.
        const wantedStatus = route.path.startsWith("/bff/") ? 401 : expectedStatus;
        const refused = entries.length === 1 && entries[0].eventType === "request.refused" && entries[0].reason === "assistant_client_elsewhere";
        if (reply.status !== wantedStatus || !refused) wrong.push(`${route.method} ${route.path}: ${reply.status} ${JSON.stringify(entries.map((entry) => entry.reason))}`);
        if (route.path.startsWith("/api/") && reply.status === 403) expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      }
      expect(casesRun, "the test ran no refusal case").toBeGreaterThan(50);
      expect(wrong).toEqual([]);
      expect(businessRows(world)).toBe(rowsBefore);
      expect(assistant.calls.length).toBe(callsBefore);
      expect(assistant.calls).toEqual([]);
    }, 180_000);
});

describe("T-AUTH-05 [FR-023] a token with no client is 401 on every covered route, the interface included", () => {
  it("answers the keyed status with the reason token_client_missing, naming no client", async () => {
    const expectedStatus = keyedRefusals()["no-bearer"];
    let casesRun = 0;
    const wrong: string[] = [];
    for (const route of [...coveredRoutes(), ...INTERFACE_ROUTES, ELEVATION_ROUTE]) {
      const requestId = randomUUID();
      const reply = await send(route, tokenOf(), { requestId });
      const entries = entriesOf(requestId);
      casesRun += 1;
      const ok = reply.status === expectedStatus && entries.length === 1 && entries[0].reason === "token_client_missing";
      if (!ok) wrong.push(`${route.method} ${route.path}: ${reply.status} ${JSON.stringify(entries.map((entry) => entry.reason))}`);
      if (reply.status === 401 && route.path.startsWith("/api/")) expect(reply.json().type).toBe("urn:srih:problem:not_signed_in");
    }
    expect(casesRun, "the test ran no refusal case").toBeGreaterThan(50);
    expect(wrong).toEqual([]);
  }, 180_000);

  it("a client id that is not shaped like one is the same as none", async () => {
    const requestId = randomUUID();
    const reply = await send(REGISTER_WRITE_ROUTE, tokenOf("not a client id!"), { requestId });
    expect(reply.status).toBe(keyedRefusals()["no-bearer"]);
    expect(entriesOf(requestId).map((entry) => entry.reason)).toEqual(["token_client_missing"]);
  });
});

describe("T-AUTH-07 [FR-023] a hub client or a Power App client on the interface is 403", () => {
  it.each([["web client", WEB_CLIENT], ["Power App client", POWER_APP_CLIENT]])("a %s token: 403 not_allowed, reason hub_client_on_interface", async (_name, client) => {
    const expectedStatus = keyedRefusals()["hub-client-token"];
    let casesRun = 0;
    for (const route of INTERFACE_ROUTES) {
      const requestId = randomUUID();
      const reply = await send(route, tokenOf(client), { requestId, body: route.method === "POST" ? JSON.stringify({ question: "Synthetic question?" }) : undefined });
      casesRun += 1;
      expect(reply.status).toBe(expectedStatus);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      expect(entriesOf(requestId).map((entry) => entry.reason)).toEqual(["hub_client_on_interface"]);
    }
    expect(casesRun, "the test ran no refusal case").toBe(INTERFACE_ROUTES.length);
    expect(assistant.calls).toEqual([]);
  });
});

describe("T-AUTH-06 [FR-010] the approved list is reviewed configuration, read from the profile", () => {
  it("no source file outside the profile loader and the server reads or writes assistantInterface, and no route names it", () => {
    const sources: string[] = [];
    const walk = (folder: string): void => {
      for (const name of readdirSync(folder)) {
        const path = join(folder, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (path.endsWith(".ts")) sources.push(path);
      }
    };
    walk("services/bff/src");
    const naming = sources.filter((path) => /assistantInterface|approvedAssistants/.test(readFileSync(path, "utf8")));
    // Reading the profile at start is allowed in these places; none is a route (api/) and none writes a setting.
    const allowed = [/config\/environment-profile\.ts$/, /server\.ts$/, /start-backend\.ts$/, /auth\/caller-application\.ts$/, /assistant-interface\//];
    expect(naming.filter((path) => !allowed.some((pattern) => pattern.test(path)))).toEqual([]);
    expect(naming.filter((path) => /\/api\//.test(path))).toEqual([]);
  });

  it("no route changes the list: a write naming assistantInterface changes nothing and the profile object is untouched", async () => {
    const before = JSON.stringify(world.backend.profile.assistantInterface);
    for (const route of [REGISTER_WRITE_ROUTE, { method: "PUT", path: "/api/v1/settings/assistantInterface" }]) {
      await send(route, tokenOf(WEB_CLIENT), { body: JSON.stringify({ assistantInterface: { approvedAssistants: [{ clientId: UNLISTED_ASSISTANT, name: "x" }] } }) });
    }
    expect(JSON.stringify(world.backend.profile.assistantInterface)).toBe(before);
    expect(world.backend.profile.assistantInterface?.approvedAssistants.map((entry) => entry.clientId)).toEqual([APPROVED_ASSISTANT, SECOND_APPROVED_ASSISTANT]);
  });

  it("a 1.5.0 profile without hubClientIds does not load, and the BFF does not start", async () => {
    const withoutHubClients = (profile: Json) => { toProfile150(profile); delete profile.identity.hubClientIds; };
    await expect(startBackendForTest({ changeProfile: withoutHubClients })).rejects.toThrow(/hubClientIds/);
    const loaded = () => {
      const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json;
      withoutHubClients(profile);
      return parseEnvironmentProfile(profile);
    };
    expect(loaded).toThrow(/hubClientIds/);
  });

  it("a 1.4.0 profile has no list and no class step: the profile holds neither setting", () => {
    const profile = parseEnvironmentProfile(JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Json);
    expect(profile.schemaVersion).toBe("1.4.0");
    expect(profile.assistantInterface?.approvedAssistants ?? []).toEqual([]);
    expect(profile.identity.hubClientIds).toBeUndefined();
  });
});

describe("T-AUTH-06 [FR-010, FR-023] a hub on a profile older than 1.5.0 has no approved list, so the interface answers nobody", () => {
  let olderHub: AccessBackend;
  // 1.4.0 is the newest version with no approved list. The Power App list is given, as the started system gives it.
  beforeAll(async () => {
    olderHub = await startAccessBackend({
      changeProfile: (profile: Json) => { profile.schemaVersion = "1.4.0"; },
      serverOptions: { assistant: assistant.services, powerAppClientIds: [POWER_APP_CLIENT] },
    });
  }, 120_000);
  afterAll(async () => { await olderHub?.close(); });

  it.each([
    ["web client", tokenOf(WEB_CLIENT)],
    ["Power App client", tokenOf(POWER_APP_CLIENT)],
    ["assistant client", tokenOf(APPROVED_ASSISTANT)],
    ["token with no client", tokenOf()],
  ])("%s: 403 on both routes, with the reason assistant_not_approved", async (_name, token) => {
    expect(olderHub.backend.profile.schemaVersion).toBe("1.4.0");
    for (const route of INTERFACE_ROUTES) {
      const requestId = randomUUID();
      const reply = await olderHub.backend.request(route.path, { method: route.method, headers: { authorization: `Bearer ${token}`, "x-request-id": requestId } });
      expect(reply.status, `${route.method} ${route.path}`).toBe(403);
      expect(reply.json().type).toBe("urn:srih:problem:not_allowed");
      const reasons = olderHub.backend.log.entries.filter((entry) => entry.requestId === requestId).map((entry) => entry.reason);
      expect(reasons).toEqual(["assistant_not_approved"]);
    }
    expect(assistant.calls).toEqual([]);
  });
});

describe("T-CALLER-01 [F-039 FR-005, ADR-F039-03] the elevation routes are not app actions, so only the web app's token may use them", () => {
  const elevationRoutes = coveredRoutes().filter((route) => route.path.startsWith("/bff/"));

  it("a Power App token gets 401 on every elevation route, as an assistant's does, with one refusal entry", async () => {
    expect(elevationRoutes.length, "the contracts name no elevation route").toBeGreaterThan(0);
    const wrong: string[] = [];
    for (const route of elevationRoutes) {
      const requestId = randomUUID();
      const reply = await send(route, tokenOf(POWER_APP_CLIENT), { requestId });
      const reasons = entriesOf(requestId).map((entry) => entry.reason);
      if (reply.status !== 401 || reasons.join() !== "caller_not_allowed_on_route") wrong.push(`${route.method} ${route.path}: ${reply.status} ${JSON.stringify(reasons)}`);
    }
    expect(wrong).toEqual([]);
  });

  it("the web app's token still reaches every elevation route's own checks", async () => {
    for (const route of elevationRoutes) {
      const requestId = randomUUID();
      const reply = await send(route, tokenOf(WEB_CLIENT), { requestId });
      expect(reply.status, `${route.method} ${route.path}`).not.toBe(401);
      expect(entriesOf(requestId), `${route.method} ${route.path}`).toEqual([]);
    }
  });
});

describe("T-AUTH-08 [FR-023] the two health routes are not covered: no token, no client check, no data", () => {
  const LIVE_BODY = { status: "ok" };
  const READY_BODY = { status: "ok", dependencies: [{ name: "environment_profile", status: "ok" }, { name: "issuer_keys", status: "ok" }] };
  const BEARERS: Array<[string, string | undefined]> = [["no bearer", undefined], ["a malformed bearer", "not-a-token"], ["an assistant-client bearer", tokenOf(APPROVED_ASSISTANT)]];

  it.each([["/health/live", LIVE_BODY], ["/health/ready", READY_BODY]])("%s answers as it always did, with exactly its own body", async (path, body) => {
    const entriesBefore = world.backend.log.entries.length;
    const storeCallsBefore = world.storeCalls();
    for (const [name, bearer] of BEARERS) {
      const reply = await world.backend.request(path, { headers: bearer ? { authorization: `Bearer ${bearer}` } : {} });
      expect(reply.status, name).toBe(200);
      expect(reply.json(), name).toEqual(body);
    }
    // No refusal for the client, no entry of any kind, and nothing read from the store.
    expect(world.backend.log.entries.length).toBe(entriesBefore);
    expect(world.storeCalls()).toBe(storeCallsBefore);
  });
});

describe("T-FLT-03 [FR-005, threat S-05, D-03] the per-address limit runs before the token check", () => {
  const LIMIT = 4;
  let limited: AccessBackend;
  let limitedAssistant: ReturnType<typeof assistantStandIn>;

  beforeAll(async () => {
    limitedAssistant = assistantStandIn();
    limited = await startAccessBackend({
      changeProfile: (profile) => { toProfile150(profile); profile.backend.rateLimit = { requests: LIMIT, unit: "minute" }; },
      serverOptions: { assistant: limitedAssistant.services, securityEvents: createInMemorySecurityEventOutbox() },
    });
  }, 120_000);
  afterAll(async () => { await limited?.close(); });

  const sendLimited = (route: Route, headers: Record<string, string>, body?: string) =>
    limited.backend.request(route.path, { method: route.method, headers: { "x-request-id": randomUUID(), ...headers }, body });

  it("calls past the limit get 429 with Retry-After, whatever bearer, claim, header or body they carry", async () => {
    const route = INTERFACE_ROUTES[1];
    const storeCallsBefore = limited.storeCalls();
    const entriesBefore = limited.backend.log.entries.length;
    // The allowance is used up by calls of every kind: none of them is answered 429, and none reads the store.
    for (let call = 0; call < LIMIT; call += 1) expect((await sendLimited(route, {})).status).not.toBe(429);
    expect(limited.storeCalls() - storeCallsBefore, "a store call ran ahead of the token check").toBe(0);
    expect(limitedAssistant.calls).toEqual([]);

    const claimChanged = fakeTokenFor(user(), { azp: UNLISTED_ASSISTANT, name: "A different claim" });
    const variants: Array<[string, Record<string, string>, string | undefined]> = [
      ["no bearer", {}, undefined],
      ["a malformed bearer", { authorization: "Bearer not-a-token" }, undefined],
      ["a valid bearer", { authorization: `Bearer ${fakeTokenFor(user(), { azp: APPROVED_ASSISTANT })}` }, undefined],
      ["another claim in an unverified token", { authorization: `Bearer ${claimChanged}` }, undefined],
      ["a forwarded-for header", { "x-forwarded-for": "203.0.113.9", "x-real-ip": "203.0.113.9" }, undefined],
      ["a different body", {}, JSON.stringify({ question: "A different question?" })],
    ];
    let casesRun = 0;
    for (const [name, headers, body] of variants) {
      const reply = await sendLimited(route, headers, body);
      casesRun += 1;
      expect(reply.status, name).toBe(429);
      expect(reply.headers["retry-after"], name).toBeDefined();
      expect(reply.json().type, name).toBe("urn:srih:problem:throttled");
    }
    expect(casesRun, "the test ran no case").toBe(variants.length);
    // Each refused call is one refusal entry that names nobody, and nothing was read or sent.
    const refused = limited.backend.log.entries.slice(entriesBefore).filter((entry) => entry.reason === "throttled");
    expect(refused).toHaveLength(variants.length);
    expect(refused.every((entry) => entry.objectId === undefined)).toBe(true);
    expect(limited.storeCalls() - storeCallsBefore).toBe(0);
    expect(limitedAssistant.calls).toEqual([]);
  });
});

describe("T-FLT-03 (D-03, G3 carry-in) the only store call before the token check is one nameless refusal entry per request", () => {
  const LIMIT = 3;
  let limited: AccessBackend;

  beforeAll(async () => {
    limited = await startAccessBackend({
      changeProfile: (profile) => { toProfile150(profile); profile.backend.rateLimit = { requests: LIMIT, unit: "minute" }; },
      serverOptions: { assistant: assistantStandIn().services, securityEvents: createInMemorySecurityEventOutbox() },
    });
  }, 120_000);
  afterAll(async () => { await limited?.close(); });

  it("a call with no bearer to F-019's ask route writes one entry naming nobody, and no other store call", async () => {
    const ask = { method: "POST", path: "/api/v1/assistant/questions" };
    const rowsBefore = limited.records.mock.readRows(limited.records.run.runId, "srih_accesslogentries").length;
    const callsBefore = limited.storeCalls();
    for (let call = 0; call < LIMIT; call += 1) {
      const reply = await limited.backend.request(ask.path, { method: ask.method, headers: { "x-request-id": randomUUID() }, body: JSON.stringify({ question: "q?" }) });
      expect(reply.status).toBe(401);
    }
    const rows = limited.records.mock.readRows(limited.records.run.runId, "srih_accesslogentries");
    // The calls the limiter let through each wrote one entry: the number of entries is the number of allowed calls, the limit.
    expect(rows.length - rowsBefore).toBe(LIMIT);
    expect(limited.storeCalls() - callsBefore).toBe(LIMIT);
    expect(rows.slice(rowsBefore).every((row) => !row.srih_userid && !row._srih_userid_value)).toBe(true);
  });
});
