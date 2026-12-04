// Tests tenant-free local start for FR-012, FR-017, FR-018, FR-004, SC-004,
// NFR-INT-09, NFR-INT-10, SIM-TEN-08, SIM-MCK-02, SIM-MCK-03,
// SIM-MCK-14, SIM-PRN-04 and SIM-PRN-12.
// F-004 additions: FR-023, FR-033, NFR-004, SIM-MCK-14, SIM-PRN-12 (SC-006): one command starts every mock, the identity mock and the backend.
import { mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readIdentitySeed } from "../../mocks/identity/identity-seed";
import {
  DEFAULT_LOCAL_PROFILE, GENERATED_SEED, startLocalMockSuite, startLocalPlaceholders, startLocalSuite, stopLocalMockSuite, type RunningSuite,
} from "../../scripts/start-local";
import { bearer, simulatedProfileJson } from "../helpers/backend-harness";
import { sendRequest } from "../helpers/identity-mock-harness";
import { writeMiniIdentitySeed } from "../helpers/mini-identity-seed";

describe("F-001 local start", () => {
  it("reports a tenant-free placeholder result", () => {
    const result = startLocalPlaceholders([]);
    expect(result).toBe(true);
  });
});

/** A port nothing is listening on right now. */
function freePort(): Promise<number> {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

/** A copy of the simulated fixture profile whose identity addresses use the given port. */
function writeProfileForPort(identityPort: number): string {
  const profile = simulatedProfileJson();
  const base = `https://127.0.0.1:${identityPort}/runs/default`;
  profile.identity.trustedIssuer = `${base}/evo-sim/v2.0`;
  profile.identity.metadataUrl = `${base}/evo-sim/v2.0/.well-known/openid-configuration`;
  profile.directoryConnector.tokenUrl = `${base}/evo-sim/oauth2/v2.0/token`;
  profile.directoryConnector.graphBaseUrl = `${base}/graph/v1.0`;
  const path = join(mkdtempSync(join(tmpdir(), "srih-start-profile-")), "profile.json");
  writeFileSync(path, JSON.stringify(profile));
  return path;
}

describe("F-004 local start", () => {
  const written: string[] = [];
  const realWrite = process.stderr.write;
  let suite: RunningSuite | undefined;
  const hadHarness = process.env.SRIH_TEST_HARNESS;

  beforeEach(() => {
    written.length = 0;
    process.stderr.write = ((text: string) => { written.push(text); return true; }) as typeof process.stderr.write;
    // Only files under tests/ set this variable; the next test proves it.
    process.env.SRIH_TEST_HARNESS = "1";
  });
  afterEach(async () => {
    process.stderr.write = realWrite;
    if (hadHarness === undefined) delete process.env.SRIH_TEST_HARNESS;
    else process.env.SRIH_TEST_HARNESS = hadHarness;
    await suite?.stop();
    suite = undefined;
    vi.restoreAllMocks();
  });

  async function start() {
    const identityPort = await freePort();
    const connections: string[] = [];
    const realConnect = net.Socket.prototype.connect;
    vi.spyOn(net.Socket.prototype, "connect").mockImplementation(function (this: net.Socket, ...args: unknown[]) {
      const first = args[0];
      connections.push(typeof first === "object" && first !== null ? String((first as { host?: string }).host ?? "localhost") : String(args[1] ?? "localhost"));
      return (realConnect as (...rest: unknown[]) => net.Socket).apply(this, args);
    } as never);
    const startedAt = Date.now();
    suite = await startLocalSuite({
      profilePath: writeProfileForPort(identityPort),
      // F-009: the started backend's pick-up reads every group of the profile, so the seed holds them all.
      identitySeedPath: writeMiniIdentitySeed({ withPickupGroups: true }),
      // Every listening part on a free port, the records and documents mocks included: their fixed defaults (3443,
      // 3444) clash with other worktrees running mocks at the same time (convergence feedback 1, item 5).
      ports: { control: await freePort(), backend: await freePort(), flows: await freePort(), records: await freePort(), documents: await freePort() },
    });
    return { elapsedSeconds: (Date.now() - startedAt) / 1000, connections };
  }

  it("reports ready for mock-control, the identity mock and the backend, in under five minutes", async () => {
    const { elapsedSeconds } = await start();
    const output = written.join("");
    expect(output).toMatch(/local-start: mock-control url=\S+ result=ready/);
    expect(output).toMatch(/local-start: identity-mock url=\S+ result=ready/);
    expect(output).toMatch(/local-start: backend url=\S+ result=ready/);
    expect(elapsedSeconds).toBeLessThan(5 * 60);
  });

  it("writes the time taken next to the operating system, processor count and memory of the machine", async () => {
    await start();
    const line = written.join("").split("\n").find((entry) => entry.includes("ready-in-seconds="));
    expect(line).toMatch(/ready-in-seconds=\d+(\.\d+)? os=\S+ \S+ cpus=\d+ memory-gb=\d+/);
    // Echoed to the real stderr so the measured time is in the test output for the implementation notes (T056).
    realWrite.call(process.stderr, `${line}\n`);
  });

  it("a fixture hub user can be issued a token and the backend accepts it, with every connection on this computer", async () => {
    const { connections } = await start();
    const certificate = readFileSync(".local/tls/cert.pem");
    const issued = await sendRequest(certificate, `${suite?.identityUrl}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${suite?.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: "test.user01@evo-sim.example" }),
    });
    expect(issued.status).toBe(201);
    const reply = await sendRequest(certificate, `${suite?.backendUrl}/api/me`, { headers: bearer(issued.json()["accessToken"]) });
    expect(reply.status).toBe(200);
    expect(reply.json().userPrincipalName).toBe("test.user01@evo-sim.example");
    for (const host of connections) expect(["127.0.0.1", "localhost", "::1"]).toContain(host);
  });

  it("the identity mock does not report ready when its seed is invalid, and says why in plain words", async () => {
    const badSeed = join(mkdtempSync(join(tmpdir(), "srih-bad-seed-")), "sys-001.json");
    writeFileSync(badSeed, JSON.stringify({ seedName: "sys-001" }));
    await expect(
      startLocalSuite({ profilePath: writeProfileForPort(await freePort()), identitySeedPath: badSeed, ports: { control: await freePort(), backend: await freePort() } }),
    ).rejects.toThrow(/identity seed/);
    const output = written.join("");
    expect(output).toMatch(/local-start: identity-mock result=failure/);
    expect(output).not.toMatch(/identity-mock url=\S+ result=ready/);
  });

  it("refuses --identity-seed from a caller that is not a test harness, and starts nothing", async () => {
    delete process.env.SRIH_TEST_HARNESS;
    const controlPort = await freePort();
    await expect(
      startLocalSuite({ profilePath: writeProfileForPort(await freePort()), identitySeedPath: writeMiniIdentitySeed(), ports: { control: controlPort, backend: await freePort() } }),
    ).rejects.toThrow(/only for tests/);
    // Nothing started: the control port is still free to bind.
    const bind = await new Promise<boolean>((resolve) => {
      const probe = net.createServer();
      probe.once("error", () => resolve(false));
      probe.listen(controlPort, "127.0.0.1", () => probe.close(() => resolve(true)));
    });
    expect(bind).toBe(true);
    expect(written.join("")).not.toMatch(/result=ready/);
  });

  // One run manager for every mock (pr feedback #2): mock-control reaches the flows mock as well as the identity mock.
  it("a mock-control fault and reset on a flows run reach the flows mock of the full start", async () => {
    await start();
    const certificate = readFileSync(".local/tls/cert.pem");
    const created = await sendRequest(certificate, `${suite?.controlUrl}/v1/mock-runs`, {
      method: "POST",
      headers: { authorization: `Bearer ${suite?.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ personaId: "MOCK-BACKGROUND-SERVICE-PERSONA", seedName: "sys-007" }),
    });
    expect(created.status).toBe(201);
    const { runId, credential } = created.json() as { runId: string; credential: string };

    const listRuns = () => fetch(
      `${suite?.flowsUrl}/providers/Microsoft.ProcessSimple/environments/Default-synthetic/flows/synthetic-reminder-flow/runs?api-version=2016-11-01`,
      { headers: { authorization: `Bearer ${credential}`, "x-ms-client-request-id": "00000000-0000-4000-8000-000000000001" } },
    );
    const control = (method: string, operation: string, body?: object) => sendRequest(certificate, `${suite?.controlUrl}/v1/mock-runs/${runId}/${operation}`, {
      method,
      headers: { authorization: `Bearer ${credential}`, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });

    expect((await listRuns()).status).toBe(200);
    expect((await control("PUT", "fault", { mode: "down" })).status).toBe(204);
    expect((await listRuns()).status).toBe(503);
    expect((await control("POST", "reset")).status).toBe(204);
    expect((await listRuns()).status).toBe(200);
  });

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
// backend answers 200, not 503 identity_unavailable. Only the identity addresses move to a free port, so this test
// cannot clash with a hub already running on this computer; the group ids under test are the default's own.
describe("F-009 default local start on the generated seed", () => {
  const realWrite = process.stderr.write;
  let suite: RunningSuite | undefined;

  afterEach(async () => {
    process.stderr.write = realWrite;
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
    process.stderr.write = (() => true) as typeof process.stderr.write;
    const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
    const base = `https://127.0.0.1:${await freePort()}/runs/default`;
    profile.identity.trustedIssuer = `${base}/evo-sim/v2.0`;
    profile.identity.metadataUrl = `${base}/evo-sim/v2.0/.well-known/openid-configuration`;
    profile.directoryConnector.tokenUrl = `${base}/evo-sim/oauth2/v2.0/token`;
    profile.directoryConnector.graphBaseUrl = `${base}/graph/v1.0`;
    const profilePath = join(mkdtempSync(join(tmpdir(), "srih-default-profile-")), "profile.json");
    writeFileSync(profilePath, JSON.stringify(profile));

    // No identitySeedPath: the start reads the generated, reviewed seed, as `npm run start:local` does.
    suite = await startLocalSuite({
      profilePath,
      ports: { control: await freePort(), backend: await freePort(), flows: await freePort(), records: await freePort(), documents: await freePort() },
    });

    const seed = readIdentitySeed(GENERATED_SEED);
    const roleGroups = new Set(
      (profile.identity.hubGroupRoles as Array<{ groupId: string; roles: string[] }>).filter((entry) => entry.roles.length > 0).map((entry) => entry.groupId),
    );
    const homeTenant = seed.tenants.find((tenant) => tenant.tenantId === profile.identity.tenantId)?.tenantKey;
    const hubUser = seed.users
      .filter((user) => user.accountEnabled && user.tenantKey === homeTenant && user.leftOffsetDays === null && (user.joinedOffsetDays ?? 0) <= 0)
      .find((user) => seed.memberships.some((membership) => membership.memberObjectId === user.id && roleGroups.has(membership.groupObjectId)));
    expect(hubUser).toBeDefined();

    const certificate = readFileSync(".local/tls/cert.pem");
    const issued = await sendRequest(certificate, `${suite.identityUrl}/runs/default/test-tokens`, {
      method: "POST",
      headers: { authorization: `Bearer ${suite.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify({ userPrincipalName: hubUser!.userPrincipalName }),
    });
    expect(issued.status).toBe(201);
    const reply = await sendRequest(certificate, `${suite.backendUrl}/api/me`, { headers: bearer(issued.json()["accessToken"]) });
    expect(reply.status).toBe(200);
  });
});

// F-012 T047 (FR-016, SIM-MCK-13, SIM-MCK-14, SIM-CON-10, SC-006, TS-32): the flows mock starts with the
// other mocks, offline, within the 300 second budget. This is the one place the start time is timed.
describe("F-012 local start with the flows mock", () => {
  it("reports the flows mock ready within 300 seconds with the network blocked", async () => {
    const reported: string[] = [];
    const writeStderr = process.stderr.write;
    const realFetch = globalThis.fetch;
    process.stderr.write = ((text: string) => {
      reported.push(text);
      return true;
    }) as typeof process.stderr.write;
    // "Network blocked": any request that leaves the loopback address fails.
    globalThis.fetch = ((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      if (!String(input).startsWith("http://127.0.0.1")) return Promise.reject(new Error("network blocked"));
      return realFetch(input, init);
    }) as typeof fetch;

    const startedAt = performance.now();
    try {
      const succeeded = await startLocalMockSuite(undefined, 0, 0);
      const elapsedSeconds = (performance.now() - startedAt) / 1000;

      expect(succeeded).toBe(true);
      expect(elapsedSeconds).toBeLessThan(300);
      const readyLine = reported.find((line) => line.startsWith("local-start: flows-mock url=") && line.includes("result=ready"));
      expect(readyLine).toBeDefined();
      expect(reported.some((line) => line.startsWith("local-start: mock-control url=") && line.includes("result=ready"))).toBe(true);

      const flowsUrl = /url=(http:\/\/127\.0\.0\.1:\d+)/.exec(readyLine as string)?.[1] as string;
      const unauthenticated = await fetch(`${flowsUrl}/providers/Microsoft.ProcessSimple/environments/Default-synthetic/flows/synthetic-reminder-flow/runs?api-version=2016-11-01`);
      expect(unauthenticated.status).toBe(401);
    } finally {
      await stopLocalMockSuite();
      process.stderr.write = writeStderr;
      globalThis.fetch = realFetch;
    }
  });
});
