// F-014 T004 (TS-35; FR-023, FR-028, SIM-MCK-05, SYN-SAF-09): CR-F014-02 on F-004's CON-01. The internal-people sync
// fills an internal person's work phone and unit from the directory, so CON-01 can read `businessPhones` (the hub keeps
// the first) and `department` (the unit).
//
// The two fields are read only when the caller asks for them (`{ workContact: true }`). A call without it sends and
// returns exactly what it did before, so F-004's eight-field `listUsers` and F-009's two-field `getUserAccount` keep
// their data minimisation (P-03) and their suites pass unchanged (implementation-notes, T004 assumption).
//
// Phones: no fictional-use range is recorded in the world facts file, so under F-003's decision D-001 the identity seed
// holds no phone value at all. A phone in a reply below is put there by the test's rewrite of the reply, never seeded.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { USER_SELECT_FIELDS, USER_WORK_CONTACT_SELECT_FIELDS } from "../../connectors/entra-directory/graph-mapping";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import { omitUnapprovedPhone } from "../../data/synthetic/phone-safety";
import { buildCon01, type Con01Test } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { buildMiniIdentitySeed, miniAccountObjectId } from "../helpers/mini-identity-seed";

const HUB_USER = miniAccountObjectId(1);
const DISABLED_LEAVER = miniAccountObjectId(3);
// One of the client's own units in the cast plan (`data/synthetic/persons/cast-plan.json`), so no name is invented.
const HUB_USER_UNIT = "Network Planning";
// Only ever written into a reply by the test, in the form `phone-safety.ts` accepts; never seeded.
const TEST_ONLY_PHONE = "0550 000 000";

const RETRY_LIMIT = 2;
const SLOW_MILLISECONDS = 300;

/** The mini seed with a unit for the hub user, and the two fields absent for every other account. */
function writeSeedWithUnit(): string {
  const seed = buildMiniIdentitySeed();
  for (const record of seed.records) {
    if (record.itemKind !== "user" || (record.mockSeedForm as { id?: string }).id !== HUB_USER) continue;
    Object.assign(record.realInterfaceForm as object, { businessPhones: [], department: HUB_USER_UNIT });
    Object.assign(record.mockSeedForm as object, { businessPhones: [], department: HUB_USER_UNIT });
  }
  const path = join(mkdtempSync(join(tmpdir(), "srih-con01-unit-")), "sys-001.json");
  writeFileSync(path, JSON.stringify(seed));
  return path;
}

/** Rewrites a Graph reply's user items with `change`, for the user with the given id only. */
function rewriteUser(userId: string, change: (user: Record<string, unknown>) => void) {
  return (_url: string, body: string): string => {
    let parsed: { value?: Array<Record<string, unknown>> } & Record<string, unknown>;
    try { parsed = JSON.parse(body); } catch { return body; }
    const items = Array.isArray(parsed.value) ? parsed.value : [parsed];
    for (const item of items) if (item.id === userId) change(item);
    return JSON.stringify(parsed);
  };
}

const selectOf = (url: string) => new URL(url).searchParams.get("$select");
const graphRequests = (built: Con01Test) => built.requests.filter((request) => request.url.includes("/graph/v1.0/"));

let identity: IdentityMockHarness;
beforeAll(async () => {
  identity = await startIdentityMockForTest({ seedPath: writeSeedWithUnit(), slowDelayMilliseconds: SLOW_MILLISECONDS, throttleRetryAfterSeconds: 1 });
});
// `identity` is undefined when the mock refused to start; the start failure is the one worth reading.
afterAll(async () => { await identity?.close(); });
afterEach(() => { identity?.manager.setFault("default", "none"); });

describe("TS-35 listUsers reads the work phone and unit when asked (CR-F014-02, FR-023)", () => {
  it("asks for the eight user fields plus businessPhones and department, and maps department to the unit", async () => {
    const built = buildCon01(identity, { settings: { pageSize: 100 } });
    const result = await built.connector.listUsers(createRequestContext(), { workContact: true });
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(graphRequests(built).every((request) => selectOf(request.url) === [...USER_SELECT_FIELDS, "businessPhones", "department"].join(","))).toBe(true);
    const hubUser = result.value.find((user) => user.objectId === HUB_USER);
    expect(hubUser).toMatchObject({ unit: HUB_USER_UNIT, workPhone: null });
  });

  it("maps the first of businessPhones to the work phone", async () => {
    const built = buildCon01(identity, {
      settings: { pageSize: 100 },
      rewrite: rewriteUser(HUB_USER, (user) => { user.businessPhones = [TEST_ONLY_PHONE, "a second number the hub does not keep"]; }),
    });
    const result = await built.connector.listUsers(createRequestContext(), { workContact: true });
    expect(result.status === "success" && result.value.find((user) => user.objectId === HUB_USER)?.workPhone).toBe(TEST_ONLY_PHONE);
  });

  it("tolerates either field absent or null: the work phone and unit are then null", async () => {
    const built = buildCon01(identity, {
      settings: { pageSize: 100 },
      rewrite: rewriteUser(HUB_USER, (user) => { delete user.businessPhones; user.department = null; }),
    });
    const result = await built.connector.listUsers(createRequestContext(), { workContact: true });
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    for (const user of result.value) {
      expect(user.workPhone).toBeNull();
      if (user.objectId === HUB_USER) expect(user.unit).toBeNull();
    }
  });

  it("refuses a businessPhones that is not a list of text as bad_data, returning no partial list", async () => {
    const built = buildCon01(identity, {
      settings: { pageSize: 100 },
      rewrite: rewriteUser(HUB_USER, (user) => { user.businessPhones = TEST_ONLY_PHONE; }),
    });
    const result = await built.connector.listUsers(createRequestContext(), { workContact: true });
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
  });

  it("without the option, still asks for the eight fields only and returns no work phone or unit (F-004 unchanged)", async () => {
    const built = buildCon01(identity, { settings: { pageSize: 100 } });
    const result = await built.connector.listUsers(createRequestContext());
    expect(graphRequests(built).every((request) => selectOf(request.url) === USER_SELECT_FIELDS.join(","))).toBe(true);
    expect(result.status).toBe("success");
    if (result.status === "success") for (const user of result.value) expect(Object.keys(user)).not.toContain("unit");
  });
});

describe("TS-35 getUserAccount reads the work phone and unit when asked (CR-F014-02)", () => {
  it("asks for id, accountEnabled, businessPhones and department, and returns the account with its work phone and unit", async () => {
    const built = buildCon01(identity);
    const result = await built.connector.getUserAccount(HUB_USER, createRequestContext(), { workContact: true });
    expect(result.status === "success" && result.value).toEqual({ objectId: HUB_USER, accountEnabled: true, workPhone: null, unit: HUB_USER_UNIT });
    expect(selectOf(graphRequests(built)[0].url)).toBe("id,accountEnabled,businessPhones,department");
  });

  it("maps the first of businessPhones, and tolerates both fields absent", async () => {
    const withPhone = buildCon01(identity, { rewrite: rewriteUser(HUB_USER, (user) => { user.businessPhones = [TEST_ONLY_PHONE]; }) });
    const phoned = await withPhone.connector.getUserAccount(HUB_USER, createRequestContext(), { workContact: true });
    expect(phoned.status === "success" && phoned.value.workPhone).toBe(TEST_ONLY_PHONE);

    const leaver = await buildCon01(identity).connector.getUserAccount(DISABLED_LEAVER, createRequestContext(), { workContact: true });
    expect(leaver.status === "success" && leaver.value).toEqual({ objectId: DISABLED_LEAVER, accountEnabled: false, workPhone: null, unit: null });
  });

  it("without the option, still asks for id and accountEnabled only and returns those two only (F-009 P-03 unchanged)", async () => {
    const built = buildCon01(identity);
    const result = await built.connector.getUserAccount(HUB_USER, createRequestContext());
    expect(result.status === "success" && Object.keys(result.value).sort()).toEqual(["accountEnabled", "objectId"]);
    expect(selectOf(graphRequests(built)[0].url)).toBe("id,accountEnabled");
  });
});

describe("TS-35 the identity mock serves both fields (mock and connector parity, SIM-MCK-16)", () => {
  async function graphGet(path: string) {
    const built = buildCon01(identity);
    // A connector call first, so the service token the reads below need is held.
    expect((await built.connector.listGroups(createRequestContext())).status).toBe("success");
    const token = graphRequests(built)[0].headers.authorization;
    return identity.request(`/runs/default/graph/v1.0${path}`, { headers: { authorization: token } });
  }

  it("listUsers accepts the connector's work-contact $select and returns exactly those fields for every user", async () => {
    const reply = await graphGet(`/users?$select=${USER_WORK_CONTACT_SELECT_FIELDS.join(",")}`);
    expect(reply.status).toBe(200);
    for (const user of reply.json().value) expect(Object.keys(user).sort()).toEqual([...USER_WORK_CONTACT_SELECT_FIELDS].sort());
  });

  it("getUserAccount accepts the work-contact $select and returns those four fields", async () => {
    const reply = await graphGet(`/users/${HUB_USER}?$select=id,accountEnabled,businessPhones,department`);
    expect(reply.status).toBe(200);
    const { "@odata.context": _context, ...account } = reply.json();
    expect(account).toEqual({ id: HUB_USER, accountEnabled: true, businessPhones: [], department: HUB_USER_UNIT });
  });

  it("getUserAccount still refuses any other $select (400)", async () => {
    expect((await graphGet(`/users/${HUB_USER}?$select=id,accountEnabled,department`)).status).toBe(400);
  });
});

describe("TS-35 the identity seed (SYN-SAF-09, SYN-SAF-06, FR-023)", () => {
  const seedText = readFileSync("data/synthetic/seeds/sys-001.json", "utf8");
  const seed = JSON.parse(seedText) as { records: Array<{ itemKind: string; tenantKey?: string; mockSeedForm: Record<string, unknown>; realInterfaceForm: Record<string, unknown> }> };
  const users = seed.records.filter((record) => record.itemKind === "user");

  it("validates against identity-seed.schema.json, which allows the two optional fields", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync("specs/004-sign-in-with-entra/contracts/identity-seed.schema.json", "utf8")));
    expect(validate(seed), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(users.some((user) => typeof user.mockSeedForm.department === "string")).toBe(true);
  });

  it("gives every client-staff account a unit from the client's own units in the cast plan, and no government mailbox one", () => {
    const plan = JSON.parse(readFileSync("data/synthetic/persons/cast-plan.json", "utf8")) as Array<{ personKind: string; unit: string }>;
    const clientUnits = new Set(plan.filter((entry) => entry.personKind === "evoenergy").map((entry) => entry.unit));
    for (const user of users) {
      const unit = user.mockSeedForm.department;
      if (user.tenantKey === "evo-sim") expect(clientUnits.has(String(unit))).toBe(true);
      else expect(unit).toBeUndefined();
      expect(user.realInterfaceForm.department).toBe(unit);
    }
  });

  it("holds only phones in the fictional range, and none while the world facts record no range (F-003 D-001)", () => {
    const facts = JSON.parse(readFileSync("data/synthetic/world-facts/world-facts.json", "utf8")) as Array<{ fact: string }>;
    const rangeRecorded = facts.some((fact) => /phone/i.test(fact.fact));
    const phones = users.flatMap((user) => (user.mockSeedForm.businessPhones as string[] | undefined) ?? []);
    for (const phone of phones) expect(omitUnapprovedPhone(phone)).toBe(phone);
    if (!rangeRecorded) expect(phones).toEqual([]);
  });
});

/** One changed CON-01 call: how to make it with the new fields, its line in the mock's log, and its value for the hub user. */
interface ChangedCall {
  name: string;
  mockOperation: string;
  call: (built: Con01Test, context?: ReturnType<typeof createRequestContext>) => Promise<ConnectorResult<unknown>>;
  hubUserOf: (value: unknown) => unknown;
}

const CHANGED_CALLS: ChangedCall[] = [
  {
    name: "listUsers",
    mockOperation: "listUsers",
    call: (built, context = createRequestContext()) => built.connector.listUsers(context, { workContact: true }),
    hubUserOf: (value) => (value as Array<{ objectId: string }>).filter((user) => user.objectId === HUB_USER),
  },
  {
    name: "getUserAccount",
    mockOperation: "getUserAccount",
    call: (built, context = createRequestContext()) => built.connector.getUserAccount(HUB_USER, context, { workContact: true }),
    hubUserOf: (value) => [value],
  },
];

/** A connector whose service token is already held, so a fault reaches the directory read and not the token request. */
async function warmConnector(settings: NonNullable<Parameters<typeof buildCon01>[1]>["settings"] = {}): Promise<Con01Test> {
  const built = buildCon01(identity, { settings: { retryLimit: RETRY_LIMIT, callTimeLimitSeconds: 2, pageSize: 100, ...settings } });
  expect((await built.connector.listGroups(createRequestContext())).status).toBe("success");
  return built;
}

async function countRequests<T>(operationId: string, run: () => Promise<T>): Promise<{ result: T; requests: number }> {
  const from = identity.mock.stateFor("default").readRequestLog().length;
  const result = await run();
  const requests = identity.mock.stateFor("default").readRequestLog().slice(from).filter((line) => line.operationId === operationId).length;
  return { result, requests };
}

const fault = (mode: "down" | "slow" | "throttled" | "bad_data" | "duplicate") => identity.manager.setFault("default", mode);
const EXPECTED_HUB_USER = { objectId: HUB_USER, workPhone: null, unit: HUB_USER_UNIT };

describe.each(CHANGED_CALLS)("TS-35 $name with the new fields under the five fault modes (SIM-MCK-05)", (changed) => {
  it(`down: unavailable after 1 + ${RETRY_LIMIT} requests`, async () => {
    const built = await warmConnector();
    fault("down");
    const { result, requests } = await countRequests(changed.mockOperation, () => changed.call(built));
    expect(result.status === "failure" && result.error.category).toBe("unavailable");
    expect(requests).toBe(1 + RETRY_LIMIT);
  });

  it("slow: succeeds within the call time limit, with the work phone and unit", async () => {
    const built = await warmConnector({ callTimeLimitSeconds: (SLOW_MILLISECONDS * 3) / 1000 });
    fault("slow");
    const result = await changed.call(built);
    expect(result.status).toBe("success");
    if (result.status === "success") expect(changed.hubUserOf(result.value)).toEqual([expect.objectContaining(EXPECTED_HUB_USER)]);
  });

  it(`throttled: throttled after 1 + ${RETRY_LIMIT} requests`, async () => {
    const built = await warmConnector();
    fault("throttled");
    const { result, requests } = await countRequests(changed.mockOperation, () => changed.call(built));
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(requests).toBe(1 + RETRY_LIMIT);
  }, 20_000);

  it("bad data: bad_data after exactly 1 request (not retried), no partial value", async () => {
    const built = await warmConnector();
    fault("bad_data");
    const { result, requests } = await countRequests(changed.mockOperation, () => changed.call(built));
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
    expect(requests).toBe(1);
  });

  it("duplicate: the hub user is returned once, with the work phone and unit", async () => {
    const built = await warmConnector();
    fault("duplicate");
    const result = await changed.call(built);
    expect(result.status).toBe("success");
    if (result.status === "success") expect(changed.hubUserOf(result.value)).toEqual([expect.objectContaining(EXPECTED_HUB_USER)]);
  });

  it("the request id the caller passes reaches the identity mock unchanged on every request", async () => {
    const built = await warmConnector({ pageSize: 1 });
    const context = createRequestContext();
    const from = identity.mock.stateFor("default").readRequestLog().length;
    expect((await changed.call(built, context)).status).toBe("success");
    const lines = identity.mock.stateFor("default").readRequestLog().slice(from).filter((line) => line.operationId === changed.mockOperation);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line.requestIdentifier).toBe(context.requestIdentifier);
  });
});
