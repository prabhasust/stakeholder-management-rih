// Tests tenant-free local start for FR-012, FR-017, FR-018, FR-004, SC-004,
// NFR-INT-09, NFR-INT-10, SIM-TEN-08, SIM-MCK-02, SIM-MCK-03,
// SIM-MCK-14, SIM-PRN-04 and SIM-PRN-12.
// F-004 additions: FR-023, FR-033, NFR-004, SIM-MCK-14, SIM-PRN-12 (SC-006): one command starts every mock, the identity mock and the backend.
// F-013 T015: every start goes through the shared helper, which starts what `npm run start:local` starts (one
// definition), on free ports. Its ready lines are `local-start: part=<name> url=<url> result=ready` (LS-03), and the one
// mock control is F-043's loopback server (R-12), so it is called over plain HTTP on 127.0.0.1.
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readIdentitySeed } from "../../mocks/identity/identity-seed";
import { DEFAULT_LOCAL_PROFILE, startLocalSystem } from "../../scripts/local-system/start-system";
import { GENERATED_SEED, startLocalPlaceholders } from "../../scripts/start-local";
import { bearer } from "../helpers/backend-harness";
import { sendRequest } from "../helpers/identity-mock-harness";
import { writeMiniIdentitySeed } from "../helpers/mini-identity-seed";
import { startSystem, SystemStartFailed, type StartedSystem } from "../helpers/started-system";

describe("F-001 local start", () => {
  it("reports a tenant-free placeholder result", () => {
    const result = startLocalPlaceholders([]);
    expect(result).toBe(true);
  });
});

const readyLine = (part: string) => new RegExp(`^local-start: part=${part} url=\\S+ result=ready$`);

describe("F-004 local start", () => {
  const written: string[] = [];
  let suite: StartedSystem | undefined;

  afterEach(async () => {
    written.length = 0;
    await suite?.stop();
    suite = undefined;
    vi.restoreAllMocks();
  });

  async function start() {
    const connections: string[] = [];
    const realConnect = net.Socket.prototype.connect;
    vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) {
      const first = args[0];
      connections.push(typeof first === "object" && first !== null ? String((first as { host?: string }).host ?? "localhost") : String(args[1] ?? "localhost"));
      return (realConnect as (...rest: unknown[]) => net.Socket).apply(this, args);
    } as never);
    const startedAt = Date.now();
    // F-009: the started backend's pick-up reads every group of the profile, so the seed holds them all.
    suite = await startSystem({ write: (line) => written.push(line), identitySeedPath: writeMiniIdentitySeed({ withPickupGroups: true }) });
    return { elapsedSeconds: (Date.now() - startedAt) / 1000, connections };
  }

  it("reports ready for mock-control, the identity mock and the backend, in under five minutes", async () => {
    const { elapsedSeconds } = await start();
    for (const part of ["mock-control", "identity-mock", "backend"]) expect(written.some((line) => readyLine(part).test(line)), part).toBe(true);
    expect(elapsedSeconds).toBeLessThan(5 * 60);
  // Why 120 s: each test starts the whole system, about 6 s with F-039's three mocks, over the 5 s default (pr-feedback-3, point 4).
  }, 120_000);

  it("writes the time taken next to the operating system, processor count and memory of the machine", async () => {
    await start();
    const line = written.find((entry) => entry.includes("ready-in-seconds="));
    expect(line).toMatch(/ready-in-seconds=\d+(\.\d+)? os=\S+ \S+ cpus=\d+ memory-gb=\d+/);
    // Echoed to stderr so the measured time is in the test output for the implementation notes (T056).
    process.stderr.write(`${line}\n`);
  }, 120_000);

  it("a fixture hub user can be issued a token and the backend accepts it, with every connection on this computer", async () => {
    const { connections } = await start();
    const issued = await sendRequest(suite!.certificate, `${suite?.addresses["identity-mock"]}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${suite?.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: "test.user01@evo-sim.example" }),
    });
    expect(issued.status).toBe(201);
    const reply = await sendRequest(suite!.certificate, `${suite?.addresses.backend}/api/me`, { headers: bearer(issued.json()["accessToken"]) });
    expect(reply.status).toBe(200);
    expect(reply.json().userPrincipalName).toBe("test.user01@evo-sim.example");
    for (const host of connections) expect(["127.0.0.1", "localhost", "::1"]).toContain(host);
  }, 120_000);

  it("the identity mock does not report ready when its seed is invalid, and says why in plain words", async () => {
    const badSeed = join(mkdtempSync(join(tmpdir(), "srih-bad-seed-")), "sys-001.json");
    writeFileSync(badSeed, JSON.stringify({ seedName: "sys-001" }));
    const failure = await startSystem({ write: (line) => written.push(line), identitySeedPath: badSeed }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(SystemStartFailed);
    expect((failure as SystemStartFailed).message).toMatch(/identity seed/);
    expect(written.some((line) => /^local-start: part=identity-mock result=failure reason="[^"]+"$/.test(line))).toBe(true);
    expect(written.some((line) => readyLine("identity-mock").test(line))).toBe(false);
  });

  it("refuses --identity-seed from a caller that is not a test harness, and starts nothing", async () => {
    // The command's own start function, with no harness variable in its environment.
    const result = await startLocalSystem({ ports: "free", identitySeedPath: writeMiniIdentitySeed(), write: (line) => written.push(line), env: {} });
    expect(result.ok).toBe(false);
    expect(result.ok ? "" : result.reason).toMatch(/only for tests/);
    expect(written.some((line) => line.includes("result=ready"))).toBe(false);
    expect(written.some((line) => line.startsWith("local-start: part="))).toBe(false);
  });

  // One run manager for every mock (pr feedback #2): mock-control reaches the flows mock as well as the identity mock.
  it("a mock-control fault and reset on a flows run reach the flows mock of the full start", async () => {
    await start();
    const controlUrl = suite!.addresses["mock-control"];
    const created = await fetch(`${controlUrl}/v1/mock-runs`, {
      method: "POST",
      headers: { authorization: `Bearer ${suite?.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ personaId: "MOCK-BACKGROUND-SERVICE-PERSONA", seedName: "sys-007" }),
    });
    expect(created.status).toBe(201);
    const { runId, credential } = await created.json() as { runId: string; credential: string };

    const listRuns = () => fetch(
      `${suite?.addresses["flows-mock"]}/providers/Microsoft.ProcessSimple/environments/Default-synthetic/flows/synthetic-reminder-flow/runs?api-version=2016-11-01`,
      { headers: { authorization: `Bearer ${credential}`, "x-ms-client-request-id": "00000000-0000-4000-8000-000000000001" } },
    );
    const control = (method: string, operation: string, body?: object) => fetch(`${controlUrl}/v1/mock-runs/${runId}/${operation}`, {
      method,
      headers: { authorization: `Bearer ${credential}`, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });

    expect((await listRuns()).status).toBe(200);
    expect((await control("PUT", "fault", { mode: "down" })).status).toBe(204);
    expect((await listRuns()).status).toBe(503);
    expect((await control("POST", "reset")).status).toBe(204);
    expect((await listRuns()).status).toBe(200);
  }, 120_000);

  it("only files under tests/ set the harness variable", () => {
    const sources: string[] = [];
    const walk = (folder: string) => {
      for (const name of readdirSync(folder)) {
        const path = join(folder, name);
        if (name === "node_modules" || name === ".local" || name === ".git" || name === ".sdd") continue;
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|js|json|yaml|yml)$/.test(name)) sources.push(path);
      }
    };
    for (const folder of ["scripts", "mocks", "services", "apps", "connectors", "data", "pipeline"]) {
      try { walk(folder); } catch { /* the folder does not exist yet */ }
    }
    for (const path of sources) expect(readFileSync(path, "utf8"), path).not.toMatch(/SRIH_TEST_HARNESS\s*=/);
  });
});

// F-009 PR feedback 1, decision 2: `npm run start:local` with no placed profile must let a seeded hub user in. The
// default profile's hub and pick-up groups are the generated seed's, so the directory pick-up reads every group and the
// backend answers 200, not 503 identity_unavailable. The shared helper starts on free ports and moves only the
// identity addresses to its identity port, so this test cannot clash with a hub already running on this computer; the
// group ids under test are the default's own (F-013 T015: started through the helper, with no profile given).
describe("F-009 default local start on the generated seed", () => {
  let suite: StartedSystem | undefined;

  afterEach(async () => {
    await suite?.stop();
    suite = undefined;
  });

  it("with no placed profile the default holds only groups the generated seed holds", () => {
    const seededGroups = new Set(readIdentitySeed(GENERATED_SEED).groups.map((group) => group.id));
    const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
    const missing = [...profile.identity.hubGroupIds, ...profile.directoryPickup.groupIds].filter((id: string) => !seededGroups.has(id));
    expect(missing).toEqual([]);
  });

  it("GET /api/me gives 200 to a seeded hub user", async () => {
    const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
    // No identitySeedPath and no profile: the start reads the generated, reviewed seed and the default profile, as
    // `npm run start:local` does.
    suite = await startSystem({ write: () => undefined });

    const seed = readIdentitySeed(GENERATED_SEED);
    const roleGroups = new Set(
      (profile.identity.hubGroupRoles as Array<{ groupId: string; roles: string[] }>).filter((entry) => entry.roles.length > 0).map((entry) => entry.groupId),
    );
    const homeTenant = seed.tenants.find((tenant) => tenant.tenantId === profile.identity.tenantId)?.tenantKey;
    const hubUser = seed.users
      .filter((user) => user.accountEnabled && user.tenantKey === homeTenant && user.leftOffsetDays === null && (user.joinedOffsetDays ?? 0) <= 0)
      .find((user) => seed.memberships.some((membership) => membership.memberObjectId === user.id && roleGroups.has(membership.groupObjectId)));
    expect(hubUser).toBeDefined();

    const issued = await sendRequest(suite.certificate, `${suite.addresses["identity-mock"]}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${suite.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: hubUser!.userPrincipalName }),
    });
    expect(issued.status).toBe(201);
    const reply = await sendRequest(suite.certificate, `${suite.addresses.backend}/api/me`, { headers: bearer(issued.json()["accessToken"]) });
    expect(reply.status).toBe(200);
  }, 120_000);
});

// F-012 T047 (FR-016, SIM-MCK-13, SIM-MCK-14, SIM-CON-10, SC-006, TS-32): the flows mock starts with the
// other mocks, offline, within the 300 second budget. This is the one place the start time is timed.
describe("F-012 local start with the flows mock", () => {
  it("reports the flows mock ready within 300 seconds with the network blocked", async () => {
    const reported: string[] = [];
    const realFetch = globalThis.fetch;
    // "Network blocked": any request that leaves the loopback address fails.
    globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (!String(input).startsWith("http://127.0.0.1")) return Promise.reject(new Error("network blocked"));
      return realFetch(input, init);
    }) as typeof fetch;

    const startedAt = performance.now();
    let system: StartedSystem | undefined;
    try {
      system = await startSystem({ write: (line) => reported.push(line) });
      const elapsedSeconds = (performance.now() - startedAt) / 1000;

      expect(elapsedSeconds).toBeLessThan(300);
      const readyFlowsLine = reported.find((line) => readyLine("flows-mock").test(line));
      expect(readyFlowsLine).toBeDefined();
      expect(reported.some((line) => readyLine("mock-control").test(line))).toBe(true);

      const flowsUrl = /url=(http:\/\/127\.0\.0\.1:\d+)/.exec(readyFlowsLine as string)?.[1] as string;
      const unauthenticated = await fetch(`${flowsUrl}/providers/Microsoft.ProcessSimple/environments/Default-synthetic/flows/synthetic-reminder-flow/runs?api-version=2016-11-01`);
      expect(unauthenticated.status).toBe(401);
    } finally {
      await system?.stop();
      globalThis.fetch = realFetch;
    }
  }, 120_000);
});
