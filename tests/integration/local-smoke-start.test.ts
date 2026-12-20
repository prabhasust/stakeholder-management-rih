// Smoke start of the Local mocks for NFR-001 (NV-01, TS-07, SIM-TEN-08) and SYN-SEED-04 (a seed from another pack
// version is refused): one command, 24 seeds, no outside connection.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { PACK_VERSION } from "../helpers/pack-config";

const repository = resolve(".");

// A module loaded before the command runs. It records every host the process tries to reach
// and keeps only the ones that are not on this machine.
const guardSource = `
import dns from "node:dns";
import net from "node:net";
import { appendFileSync } from "node:fs";
const log = process.env.GUARD_LOG;
const isLoopback = (host) => !host || ["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(String(host));
const record = (host) => { if (!isLoopback(host)) appendFileSync(log, host + "\\n"); };
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  // net.connect hands over its arguments already normalised as [options, callback].
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  record(typeof first === "object" && first !== null ? first.host : args[1]);
  return connect.apply(this, args);
};
const lookup = dns.lookup;
dns.lookup = function (host, ...rest) { record(host); return lookup.call(this, host, ...rest); };
`;

// The tsx loader, found from this checkout, because the working folder of the command has no node_modules.
function tsxLoader(): string {
  const resolved = createRequire(join(repository, "package.json")).resolve("tsx");
  return pathToFileURL(`${resolved.slice(0, resolved.indexOf("/node_modules/tsx/"))}/node_modules/tsx/dist/loader.mjs`).href;
}

function runSmoke(workingFolder: string, guardLog: string) {
  const guard = join(workingFolder, "guard.mjs");
  writeFileSync(guard, guardSource);
  const started = performance.now();
  const run = spawnSync(process.execPath, ["--import", tsxLoader(), "--import", pathToFileURL(guard).href, join(repository, "scripts/start-local.ts"), "--smoke"], {
    cwd: workingFolder,
    env: { PATH: process.env.PATH ?? "", GUARD_LOG: guardLog },
    encoding: "utf8",
    timeout: 300000,
  });
  return { run, wallMs: performance.now() - started };
}

/** A working folder that holds only what the command reads, so a seed can be edited without touching the checkout. */
function workingCopy(): string {
  const folder = mkdtempSync(join(tmpdir(), "f048-smoke-"));
  mkdirSync(join(folder, "data/synthetic"), { recursive: true });
  cpSync("data/synthetic/seeds", join(folder, "data/synthetic/seeds"), { recursive: true });
  cpSync("data/synthetic/generated", join(folder, "data/synthetic/generated"), { recursive: true });
  cpSync("specs/002-connector-framework-and-mock", join(folder, "specs/002-connector-framework-and-mock"), { recursive: true });
  // The identity seed starts only with an approved review record (F-004, FR-033), so the log and the records come too.
  cpSync("data/synthetic/directory", join(folder, "data/synthetic/directory"), { recursive: true });
  mkdirSync(join(folder, "governance/approvals"), { recursive: true });
  cpSync("governance/approvals/004-sign-in-with-entra", join(folder, "governance/approvals/004-sign-in-with-entra"), { recursive: true });
  return folder;
}

/** True once a person has recorded an approved review of the identity seed (H5). */
function identitySeedIsReviewed(): boolean {
  try {
    loadMockSeed("sys-001");
    return true;
  } catch {
    return false;
  }
}

describe("NFR-001 the connection guard", () => {
  it("records an attempt to reach a host outside this machine", () => {
    const folder = mkdtempSync(join(tmpdir(), "f048-guard-"));
    const guard = join(folder, "guard.mjs");
    const guardLog = join(folder, "guard.log");
    writeFileSync(guard, guardSource);
    // 192.0.2.1 is a documentation address; the attempt is recorded and the process is stopped before any traffic leaves.
    spawnSync(process.execPath, ["--import", pathToFileURL(guard).href, "-e", "const s = require('node:net').connect(80, '192.0.2.1'); s.on('error', () => {}); setTimeout(() => process.exit(0), 50);"], {
      env: { PATH: process.env.PATH ?? "", GUARD_LOG: guardLog },
      timeout: 10000,
    });
    expect(readFileSync(guardLog, "utf8")).toContain("192.0.2.1");
  });
});

describe("NFR-001 smoke start", () => {
  it("starts 24 seeds in under 300 seconds with no outside connection", () => {
    const folder = workingCopy();
    const guardLog = join(folder, "guard.log");
    const { run } = runSmoke(folder, guardLog);
    const line = run.stdout.split("\n").find((entry) => entry.startsWith("local-start: smoke"));
    if (identitySeedIsReviewed()) {
      expect(run.status, run.stderr).toBe(0);
      expect(line).toMatch(/^local-start: smoke seeds=24 elapsedMs=\d+ result=success$/);
    } else {
      // Until a person records the review (H5), the 23 other seeds start and the identity seed is refused for that reason.
      expect(run.status).toBe(1);
      expect(line).toMatch(/^local-start: smoke seeds=23 elapsedMs=\d+ result=failure$/);
      expect(`${run.stdout}${run.stderr}`).toMatch(/review/);
    }
    expect(Number(line?.match(/elapsedMs=(\d+)/)?.[1])).toBeLessThan(300000);
    expect(existsSync(guardLog) ? readFileSync(guardLog, "utf8").trim() : "").toBe("");
    // The command may take up to 300 seconds, so the test needs more than Vitest's 5-second default.
  }, 360_000);

  it("exits 1 and names the seed and both versions when a seed has another pack version", () => {
    const folder = workingCopy();
    const seedPath = join(folder, "data/synthetic/seeds/sys-006.json");
    const seed = JSON.parse(readFileSync(seedPath, "utf8")) as { packVersion: string };
    seed.packVersion = "9.9.9";
    writeFileSync(seedPath, JSON.stringify(seed));
    // F-009: the folder also holds the change records (sys-001-changes.json), which are not a mock's seed.
    expect(mockSeedFileNames(join(folder, "data/synthetic/seeds")).length).toBe(24);
    const { run } = runSmoke(folder, join(folder, "guard.log"));
    expect(run.status).toBe(1);
    const output = `${run.stdout}${run.stderr}`;
    expect(output).toContain("sys-006");
    expect(output).toContain("9.9.9");
    // The pack's own version, read from its configuration, so a later pack version needs no edit here.
    expect(output).toContain(PACK_VERSION);
    expect(output).toMatch(/result=failure/);
  }, 120_000);
});
