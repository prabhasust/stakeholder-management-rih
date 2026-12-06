// F-014 T030 (TS-32 door part; FR-023, NFR-SEC-A11, ADR-F014-03; IPS-03): the sync's own identity.
// - Every write the sync makes is made under a `DirectorySyncCallContext` of the `records-directory-sync` identity, never
//   a user's context or the service's.
// - The sync's token on a register door, as a bearer, is refused and changes nothing: no user route accepts the identity.
// - The sync reads no record and writes nothing but internal people: after a run, the store holds the same persons plus
//   only internal ones, and every one of them is a hub user's.
// (The store's own refusals of the identity are TS-32's contract part: tests/contract/record-store-directory-sync.test.ts.)
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isDirectorySyncCallContext, type DirectorySyncCallContext, type InternalPersonFields, type RegisterStorePort } from "../../connectors/record-store/port";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountsOfKind, internalPeopleInStore } from "../support/internal-people-store";

let system: StartedSystem;
const seen: Array<{ context: DirectorySyncCallContext; person: InternalPersonFields }> = [];

beforeAll(async () => {
  // The sync reads the store from the access services when it runs, so they can be made once the records mock is up.
  const holder: { access?: BackendAccessServices } = {};
  const held = () => (holder.access ?? {}) as unknown as Record<PropertyKey, unknown>;
  const access = new Proxy({} as BackendAccessServices, {
    get: (_target, property) => held()[property],
    has: (_target, property) => property in held(),
    ownKeys: () => Reflect.ownKeys(held()),
    getOwnPropertyDescriptor: (_target, property) => (property in held() ? { configurable: true, enumerable: true, writable: true, value: held()[property] } : undefined),
  });
  system = await startSystem({ write: () => undefined, backendExtras: { access } });
  const simulated = createSimulatedAccessServices("simulated", system.recordsMock)!;
  const observed: RegisterStorePort = {
    ...simulated.registerStore!,
    writeInternalPerson: (context, person) => {
      seen.push({ context, person });
      return simulated.registerStore!.writeInternalPerson(context, person);
    },
  };
  holder.access = { ...simulated, registerStore: observed };
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-32 the sync acts only as the directory sync identity", () => {
  it("nfr_sec_a11 every write is made under a DirectorySyncCallContext of records-directory-sync, with the sync token", async () => {
    const result = await system.runInternalPeopleSync();
    expect(result.kind).toBe("succeeded");
    expect(seen).toHaveLength(accountsOfKind("hub_user_active").length);
    for (const { context } of seen) {
      expect(isDirectorySyncCallContext(context)).toBe(true);
      expect(context.identity).toEqual({ kind: "service", reference: "records-directory-sync" });
      expect(context.directorySyncToken).toBe(system.recordsMock.run.directorySyncToken);
      expect(context.requestContext.requestIdentifier).toMatch(/^[0-9a-f-]{36}$/);
    }
    expect(new Set(seen.map((entry) => entry.context.requestContext.requestIdentifier)).size, "a request id for each write").toBe(seen.length);
  });

  it("nfr_sec_a11 the sync writes the directory fields and the hub user only, nothing about scope, level, owner or type", () => {
    for (const { person } of seen) {
      expect(Object.keys(person).every((key) => ["hubUser", "givenName", "familyName", "positionTitle", "branch", "workEmail", "workPhone"].includes(key)), Object.keys(person).join(",")).toBe(true);
    }
  });

  it("nfr_sec_a11 the sync's token on any register door is refused, and changes nothing", async () => {
    const before = (await internalPeopleInStore(system)).length;
    const token = system.recordsMock.run.directorySyncToken;
    const anId = randomUUID();
    const tries: Array<[string, string, unknown?]> = [
      ["GET", "/api/v1/register/stakeholders"],
      ["GET", `/api/v1/register/people/${anId}`],
      ["GET", `/api/v1/register/organisations/${anId}/tree`],
      ["POST", "/api/v1/register/duplicate-check", { kind: "person", familyName: "Example" }],
      ["POST", "/api/v1/register/people", { familyName: "Example" }],
      ["PATCH", `/api/v1/register/people/${anId}`, { positionTitle: "Example" }],
      ["POST", `/api/v1/register/people/${anId}/archive`],
    ];
    for (const [method, path, body] of tries) {
      const reply = await callBackend(system, token, method, path, { body, headers: { "idempotency-key": randomUUID(), "if-match": "1" } });
      // ASSUMPTION (T030): the backend does not know this token as a sign-in, so it answers 401 (not signed in) rather than
      // 403; either way the identity is refused and nothing is changed.
      expect([401, 403], `${method} ${path}: ${reply.status}`).toContain(reply.status);
    }
    expect((await internalPeopleInStore(system)).length).toBe(before);
  });
});
