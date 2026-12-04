// T009 (TS-01, TS-02, TS-03; FR-001, FR-002, FR-006, NFR-INT-02, NFR-INT-09, NFR-INT-10, SIM-PRN-12, SIM-MCK-08,
// SIM-MCK-14, SIM-TEN-08, SIM-ENV-05): `npm run start:local`, run as a person runs it, as its own process, with every
// connection that leaves this computer refused (LS-06). It uses the settings ports (3000, 3101, 4443, 5173, ...), so
// nothing else may hold them while it runs.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { systemPartNames } from "../../scripts/local-system/system-definition";

const FIVE_MINUTES_SECONDS = 300;
const LIVE_REFUSAL = 'local-start: refused reason="Live mode is not allowed in a simulation environment. Nothing was started."';
const PRELOAD = resolve("tests/support/block-outbound-network-preload.mjs");

interface CommandRun {
  lines: string[];
  exitCode: number | null;
}

/**
 * Runs `npm run start:local` with the given arguments and environment. Stops it with SIGTERM once a line matches
 * `stopWhen`, or waits for it to exit on its own. Every line it writes, to either stream, is kept.
 */
function runStartCommand(args: string[], env: Record<string, string> = {}, stopWhen?: RegExp): Promise<CommandRun> {
  return new Promise((done) => {
    const child = spawn("npm", ["run", "start:local", "--", ...args], {
      env: { ...process.env, ...env, NODE_OPTIONS: `--import ${PRELOAD}` },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const lines: string[] = [];
    const take = (chunk: Buffer) => {
      for (const line of chunk.toString("utf8").split("\n").filter((text) => text.trim() !== "")) {
        lines.push(line);
        if (stopWhen?.test(line)) child.kill("SIGTERM");
      }
    };
    child.stdout.on("data", take);
    child.stderr.on("data", take);
    child.on("exit", (exitCode) => done({ lines, exitCode }));
  });
}

const partLines = (lines: string[]) => lines.filter((line) => line.startsWith("local-start: part="));
const partNameOf = (line: string) => /part=(\S+)/.exec(line)?.[1];

/** True when a port can be bound again, so whatever listened on it has stopped. */
function isPortFree(port: number): Promise<boolean> {
  return new Promise((done) => {
    const probe = net.createServer();
    probe.once("error", () => done(false));
    probe.listen(port, "127.0.0.1", () => probe.close(() => done(true)));
  });
}

/** A copy of the simulated fixture profile with one change. */
function writeProfile(change: (profile: Record<string, unknown>) => void): string {
  const profile = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")) as Record<string, unknown>;
  change(profile);
  const path = join(mkdtempSync(join(tmpdir(), "srih-start-command-")), "profile.json");
  writeFileSync(path, JSON.stringify(profile));
  return path;
}

describe("LS-06 the network block the command runs under", () => {
  it("refuses a connection to an address outside this computer in a process started with it", async () => {
    // 192.0.2.1 is a documentation address (RFC 5737): nothing answers there, and the block refuses it before trying.
    const script = "require('node:net').connect(80, '192.0.2.1'); process.stdout.write('not blocked')";
    const output = await new Promise<string>((done) => {
      const child = spawn(process.execPath, ["-e", script], { env: { ...process.env, NODE_OPTIONS: `--import ${PRELOAD}` } });
      let text = "";
      child.stdout.on("data", (chunk: Buffer) => { text += chunk.toString("utf8"); });
      child.stderr.on("data", (chunk: Buffer) => { text += chunk.toString("utf8"); });
      child.on("exit", () => done(text));
    });
    expect(output).toContain("Outbound network is blocked");
    expect(output).not.toContain("not blocked");
  });
});

describe("TS-01 npm run start:local starts every part with outbound network blocked", () => {
  it("fr_001 writes one ready line per part in LS-02 order, then the time under 300 seconds, and prints no credential", async () => {
    const run = await runStartCommand([], {}, /^local-start: ready-in-seconds=/);

    const ready = partLines(run.lines);
    expect(ready.every((line) => line.endsWith("result=ready")), ready.join("\n")).toBe(true);
    expect(ready.map(partNameOf)).toEqual(systemPartNames());
    const timing = run.lines.find((line) => line.startsWith("local-start: ready-in-seconds="));
    expect(timing).toMatch(/^local-start: ready-in-seconds=\d+(\.\d+)? os=\S+ \S+ cpus=\d+ memory-gb=\d+$/);
    expect(Number(/ready-in-seconds=(\S+)/.exec(timing ?? "")?.[1])).toBeLessThan(FIVE_MINUTES_SECONDS);
    const output = run.lines.join("\n");
    expect(output).not.toContain("MOCK-TOKEN-");
    expect(output).not.toMatch(/bearer[=: ]+\S/i);
    // Every address the parts listen on is on this computer.
    for (const url of ready.flatMap((line) => /url=(\S+)/.exec(line)?.[1] ?? [])) expect(new URL(url).hostname).toBe("127.0.0.1");
  }, 360_000);
});

describe("TS-02 a part that cannot start stops the whole start", () => {
  it("fr_002 a seed of another pack version gives one failure line with the part and the reason, frees every port and exits 1", async () => {
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as Record<string, unknown>;
    const stalePath = join(mkdtempSync(join(tmpdir(), "srih-stale-seed-")), "sys-001.json");
    writeFileSync(stalePath, JSON.stringify({ ...seed, packVersion: "0.0.1" }));

    // Only a test harness may name another identity seed (F-004 assertSeedOptionAllowed).
    const run = await runStartCommand(["--identity-seed", stalePath], { SRIH_TEST_HARNESS: "1" });

    expect(run.exitCode).toBe(1);
    const failures = run.lines.filter((line) => line.includes("result=failure"));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatch(/^local-start: part=identity-mock result=failure reason="[A-Z][^"]+"$/);
    expect(run.lines.some((line) => line.startsWith("local-start: ready-in-seconds="))).toBe(false);
    const startedPorts = partLines(run.lines).flatMap((line) => /url=\S+:(\d+)/.exec(line)?.[1] ?? []).map(Number);
    expect(startedPorts.length).toBeGreaterThan(0);
    for (const port of startedPorts) expect(await isPortFree(port), `port ${port}`).toBe(true);
  }, 120_000);
});

describe("TS-03 live mode is refused before anything starts", () => {
  it("fr_006 a profile in live mode: exit 1, the refusal sentence, no part started", async () => {
    const run = await runStartCommand(["--profile", writeProfile((profile) => { profile.mode = "live"; })]);

    expect(run.exitCode).toBe(1);
    expect(run.lines).toContain(LIVE_REFUSAL);
    expect(partLines(run.lines)).toEqual([]);
  }, 120_000);

  it("fr_006 a connector mode set to live: exit 1, the refusal sentence, no part started", async () => {
    const run = await runStartCommand([], { CON09_MODE: "live" });

    expect(run.exitCode).toBe(1);
    expect(run.lines).toContain(LIVE_REFUSAL);
    expect(partLines(run.lines)).toEqual([]);
  }, 120_000);
});
