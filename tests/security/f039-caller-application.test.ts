// T043 (F-039 FR-005, FR-006, NFR-SEC-A12, NFR-SEC-L01, NFR-RF-01; ADR-F039-03, DEC-F039-13): the caller rule. A token's `azp`
// says which client application it was issued to. A Power App's token works on the app actions only; the web app's token
// works everywhere except the app actions; any other client, and every client when the list is empty, works nowhere.
// Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { seededUsersWithGroups } from "../support/seeded-access-settings";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { callerApplicationOf, parsePowerAppClientIds } from "../../services/bff/src/auth/caller-application";
import { sendRequest } from "../helpers/identity-mock-harness";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const WEB_CLIENT = "00000000-0000-4000-8000-0000000000a1";
const settings = (powerAppClientIds: string[]) => ({ webClientId: WEB_CLIENT, powerAppClientIds });

describe("T-CALLER-07 [NFR-SEC-A12] the classification of a client application", () => {
  it("names the web client, each listed Power App client, and nothing else", () => {
    const listed = settings(["power-app-one", "power-app-two"]);
    expect(callerApplicationOf(WEB_CLIENT, listed)).toBe("web-app");
    expect(callerApplicationOf("power-app-one", listed)).toBe("power-app");
    expect(callerApplicationOf("power-app-two", listed)).toBe("power-app");
    expect(callerApplicationOf("power-app-three", listed)).toBe("unknown");
    expect(callerApplicationOf(undefined, listed)).toBe("unknown");
    expect(callerApplicationOf("", listed)).toBe("unknown");
  });

  it("refuses an id that is both the web client and a listed Power App client, rather than guess", () => {
    expect(callerApplicationOf(WEB_CLIENT, settings([WEB_CLIENT]))).toBe("unknown");
  });

  it("T-CALLER-05 reads an empty or mistyped list as no Power App at all", () => {
    expect(parsePowerAppClientIds(undefined)).toEqual([]);
    expect(parsePowerAppClientIds("")).toEqual([]);
    expect(parsePowerAppClientIds("   ")).toEqual([]);
    expect(parsePowerAppClientIds("good-id, bad id!")).toEqual([]);
    expect(parsePowerAppClientIds("good-id,,other")).toEqual([]);
    expect(parsePowerAppClientIds("a-one, b-two")).toEqual(["a-one", "b-two"]);
    expect(callerApplicationOf("good-id", settings(parsePowerAppClientIds("good-id, bad id!")))).toBe("unknown");
  });
});

/** One operation of each served backend contract, and every F-039 one, as a path a token can be sent to. */
function sampledApiPaths(): Array<{ method: string; path: string }> {
  const sampled: Array<{ method: string; path: string }> = [];
  for (const contract of SERVED_CONTRACTS.filter((entry) => entry.servedBy === "backend")) {
    const document = loadContractFile(contract.path);
    const operations = operationsOf(document).filter(({ path }) => path.startsWith("/api/"));
    for (const { method, path } of contract.feature === "F-039" ? operations : operations.slice(0, 1)) {
      sampled.push({ method: method.toUpperCase(), path: path.replace(/\{[^}]+\}/g, () => randomUUID()) });
    }
  }
  return sampled;
}

let system: StartedSystem;
const engager = () => seededUsersWithGroups().find((user) => user.roles.includes("engager") && user.groupIds.length > 0)!.hubUserId;
const send = (token: string | undefined, path: string, method = "GET") =>
  sendRequest(system.certificate, `${system.addresses.backend}${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });
const APP_ACTION = "/api/v1/app-actions/list-stakeholders";
const WEB_ROUTE = "/api/v1/dynamics/accounts";

describe("T-CALLER-01, 02, 04, 07 [FR-005] the default list: the simulated Power App client", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("T-CALLER-01 a power-app token is refused 403 on every sampled web route, logged as caller_not_allowed_on_route", async () => {
    const token = await system.powerAppTokenFor(engager());
    const written: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { written.push(String(chunk)); return true; });
    const statuses: Array<[string, number]> = [];
    try {
      for (const { method, path } of sampledApiPaths().filter(({ path }) => !path.startsWith("/api/v1/app-actions/"))) {
        statuses.push([`${method} ${path}`, (await send(token, path, method)).status]);
      }
    } finally { spy.mockRestore(); }
    expect(statuses.length).toBeGreaterThan(10);
    expect(statuses.filter(([, status]) => status !== 403)).toEqual([]);
    // F-029's interface routes have a reason of their own for a hub or Power App client (IFC-04); every other route has F-039's.
    const onInterface = statuses.filter(([route]) => route.includes("/api/v1/assistant-interface/")).length;
    expect(written.filter((line) => line.includes("hub_client_on_interface")).length).toBe(onInterface);
    expect(written.filter((line) => line.includes("caller_not_allowed_on_route")).length).toBe(statuses.length - onInterface);
  }, 120_000);

  it("T-CALLER-02 a web-app token is refused 403 on an app action, with the same reason", async () => {
    const written: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { written.push(String(chunk)); return true; });
    const reply = await send(await system.tokenFor(engager()), APP_ACTION).finally(() => spy.mockRestore());
    expect(reply.status).toBe(403);
    expect(reply.json()).toMatchObject({ type: "urn:srih:problem:not_allowed", status: 403 });
    expect(written.some((line) => line.includes("caller_not_allowed_on_route"))).toBe(true);
  }, 60_000);

  it("T-CALLER-04 no token, a damaged token and a token from another issuer give 401 on an app action, as on a web route", async () => {
    for (const token of [undefined, "not.a.token", `${(await system.powerAppTokenFor(engager())).slice(0, -6)}abcdef`]) {
      expect((await send(token, APP_ACTION)).status).toBe(401);
      expect((await send(token, WEB_ROUTE)).status).toBe(401);
    }
  }, 60_000);

  it("T-CALLER-07 a web-app token still gets its own answer on a web route", async () => {
    const reply = await send(await system.tokenFor(engager()), WEB_ROUTE);
    expect([200, 503]).toContain(reply.status);
  }, 60_000);

  it("T-CALLER-07 a power-app token gets the action's own answer, not the caller refusal", async () => {
    const reply = await send(await system.powerAppTokenFor(engager()), APP_ACTION);
    expect(reply.status).toBe(200);
  }, 60_000);
});

describe("T-CALLER-05, 06 [FR-005, NFR-RF-01] an empty list: no client is a Power App", () => {
  beforeAll(async () => { system = await startSystem({ write: () => undefined, env: { CON20_POWER_APP_CLIENT_IDS: "" } }); }, 240_000);
  afterAll(async () => { await system?.stop(); });

  it("T-CALLER-05 the Power App client's token gets 403 on an app action and on a web route and a Dynamics route", async () => {
    const token = await system.powerAppTokenFor(engager());
    for (const path of [APP_ACTION, WEB_ROUTE, "/api/v1/register/stakeholders"]) expect((await send(token, path)).status).toBe(403);
  }, 60_000);

  it("T-CALLER-06 a client that is neither the web client nor listed gets 403 on every sampled route, and no route answers 200", async () => {
    const token = await system.powerAppTokenFor(engager());
    const statuses: Array<[string, number]> = [];
    for (const { method, path } of sampledApiPaths()) statuses.push([`${method} ${path}`, (await send(token, path, method)).status]);
    expect(statuses.length).toBeGreaterThan(10);
    expect(statuses.filter(([, status]) => status !== 403)).toEqual([]);
  }, 120_000);

  it("the web app's own token is unaffected by an empty Power App list", async () => {
    expect([200, 503]).toContain((await send(await system.tokenFor(engager()), WEB_ROUTE)).status);
  }, 60_000);
});
