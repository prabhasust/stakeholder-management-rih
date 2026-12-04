// T043 (FR-025, NFR-SEC-L03, NFR-AVL-11; SC-011): the pick-up health check warns operations before any user is refused.
//
// TS-F009-HLT-01: from a last success at simulated S, whether the directory is down, the pick-up is stopped or a read
//   never returns, the monitoring mock holds exactly 1 `flow.failed` and 1 "Flow failure" alert at S+30, both before
//   the first 503 at S+60. The `refusal` detail says why: the failure's category, or `stopped` when no read failed.
// TS-F009-HLT-02: more failed reads in the same outage send nothing more; a success then a new 30-minute outage sends
//   exactly one more.
// TS-F009-HLT-05 (part): through the real backend start (T044), with the read timer stopped, the health timer still
//   checks once per simulated minute (fake interval timer; the hub clock moves with it).
// TS-F009-HLT-03: the pick-up is not an F-012 job (ADR-002), so an outage raises 0 F-012 support alerts.
// TS-F009-PRF-01: read duration and per-request confirmation time, reported only (the plan names no budget, P12).
//
// The world: the change world (tests/support/f009-change-world.ts) given F-008's outbox, so the real events and health
// check run on it; F-008's dispatch job carries the outbox to the sys-011 mock each minute. Synthetic data only.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { startBackend, type StartedBackend } from "../../services/bff/src/start-backend";
import { changeRecord, ScriptedDirectory, startChangeWorld, WORLD_START, type ChangeWorld } from "../support/f009-change-world";
import { startSiemWorld, type SiemWorld } from "../support/f009-siem-world";

/** A mover who holds hub groups before and after, so /api/me answers 200 while the record is fresh. */
const USER_CHANGE = changeRecord("CHG-SIM-004");
const MINUTE = 60_000;
const ALERT_AFTER_MINUTES = 30;
const REFUSED_FROM_MINUTE = 60;

type Outage = "directory down" | "pick-up stopped" | "read never returns";

interface OutageWorld {
  world: ChangeWorld;
  siem: SiemWorld;
  /** A token issued at S, after the last successful read. */
  token: string;
}

let opened: OutageWorld | undefined;
let backendStarted: StartedBackend | undefined;
let backendSiem: SiemWorld | undefined;

afterEach(async () => {
  vi.useRealTimers();
  await opened?.world.close();
  await opened?.siem.stop();
  opened = undefined;
  const server = backendStarted?.server;
  if (server) await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
  backendStarted = undefined;
  await backendSiem?.stop();
  backendSiem = undefined;
});

/** The world at S: one successful read, then a token issued. */
async function startAtS(): Promise<OutageWorld> {
  let world: ChangeWorld | undefined;
  const clock = { now: () => (world ? world.clock.now() : new Date(WORLD_START)) };
  const siem = await startSiemWorld(clock);
  world = await startChangeWorld({ changes: [USER_CHANGE], securityEvents: siem.outbox });
  world.at(0);
  const first = await world.pickup.runNow();
  if (first.kind !== "succeeded") throw new Error("The first read at S should succeed.");
  opened = { world, siem, token: world.tokenFor(USER_CHANGE.directoryObjectId) };
  return opened;
}

const flowFailures = (events: SecurityEvent[]) => events.filter((event) => event.type === "flow.failed");
const refusalOf = (event: SecurityEvent) => /refusal=([^;]+)/.exec(String(event.detail))?.[1];

/** What happened, minute by minute, from S+1 to the last minute: when the event, the alert and the first 503 came. */
interface Timeline { eventMinute?: number; alertMinute?: number; first503Minute?: number }

/**
 * Moves the hub clock one simulated minute at a time. Each minute: a read at every schedule slot (unless the pick-up is
 * stopped), the health timer's check, F-008's dispatch, and one /api/me request with the token issued at S.
 */
async function runMinutes(opened: OutageWorld, from: number, to: number, readAtSlots: boolean, timeline: Timeline = {}): Promise<Timeline> {
  const { world, siem, token } = opened;
  const every = world.backend.profile.directoryPickup!.everyMinutes;
  for (let minute = from; minute <= to; minute += 1) {
    world.at(minute);
    // A read that never returns is never awaited: a second call returns the same run (directory-pickup.ts).
    if (readAtSlots && minute % every === 0) void world.pickup.runNow().catch(() => undefined);
    await world.healthTimer!.checkNow();
    await siem.dispatch();
    if (timeline.eventMinute === undefined && flowFailures(await siem.received()).length > 0) timeline.eventMinute = minute;
    if (timeline.alertMinute === undefined && (await siem.alerts()).some((alert) => alert.rule === "flow_failure")) timeline.alertMinute = minute;
    if (timeline.first503Minute === undefined && (await world.ask("/api/me", token)).reply.status === 503) timeline.first503Minute = minute;
  }
  return timeline;
}

async function startOutage(outage: Outage): Promise<OutageWorld> {
  const started = await startAtS();
  if (outage === "directory down") started.world.directory.outage = "unavailable";
  if (outage === "read never returns") started.world.directory.outage = "never_answers";
  if (outage === "pick-up stopped") {
    started.world.pickup.start();
    started.world.pickup.stop();
  }
  return started;
}

describe("TS-F009-HLT-01 the late pick-up event comes 30 minutes before the first refusal", () => {
  it.each([
    ["directory down", "unavailable"],
    ["pick-up stopped", "stopped"],
    ["read never returns", "stopped"],
  ] as const)("%s: 1 flow.failed and 1 Flow failure alert at S+30, the first 503 at S+60, refusal=%s", async (outage, refusal) => {
    const started = await startOutage(outage);
    const timeline = await runMinutes(started, 1, REFUSED_FROM_MINUTE, outage !== "pick-up stopped");

    expect(timeline.eventMinute).toBe(ALERT_AFTER_MINUTES);
    expect(timeline.alertMinute).toBe(ALERT_AFTER_MINUTES);
    expect(timeline.first503Minute).toBe(REFUSED_FROM_MINUTE);

    const failures = flowFailures(await started.siem.received());
    expect(failures).toHaveLength(1);
    expect(refusalOf(failures[0])).toBe(refusal);
    expect(failures[0].detail).toMatch(/^flowId=directory-pickup;step=read_members;refusal=/);
    expect((await started.siem.alerts()).filter((alert) => alert.rule === "flow_failure")).toHaveLength(1);
  });
});

describe("TS-F009-HLT-02 one event per outage", () => {
  it("more failed reads add 0 events; a success then a new 30-minute outage adds exactly 1", async () => {
    const started = await startOutage("directory down");
    await runMinutes(started, 1, 90, true);
    expect(flowFailures(await started.siem.received())).toHaveLength(1);

    // The directory answers again at S+90 (a slot): the outage ends there.
    started.world.directory.outage = undefined;
    started.world.at(90);
    expect((await started.world.pickup.runNow()).kind).toBe("succeeded");
    // It goes down again at once: the next event is due 30 minutes after the success, and not before.
    started.world.directory.outage = "unavailable";
    await runMinutes(started, 91, 90 + ALERT_AFTER_MINUTES - 1, true);
    expect(flowFailures(await started.siem.received())).toHaveLength(1);
    await runMinutes(started, 90 + ALERT_AFTER_MINUTES, 125, true);
    const failures = flowFailures(await started.siem.received());
    expect(failures).toHaveLength(2);
    expect(failures[1].time).toBe(new Date(WORLD_START + 120 * MINUTE).toISOString());
    expect((await started.siem.alerts()).filter((alert) => alert.rule === "flow_failure")).toHaveLength(2);
  });
});

describe("TS-F009-HLT-05 (part) the health timer runs with the read timer stopped", () => {
  it("startBackend's health timer checks once per simulated minute after stop(): the event comes at S+30", async () => {
    let time = WORLD_START;
    const clock = { now: () => new Date(time) };
    backendSiem = await startSiemWorld(clock);
    // Only the interval timer is faked: the health timer uses it, and the server and fetch keep real time.
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    backendStarted = await startBackend({
      profilePath: "tests/fixtures/environment-profiles/simulated.json", port: 0,
      certificatePath: ".local/tls/cert.pem", keyPath: ".local/tls/key.pem",
      pickupDirectory: new ScriptedDirectory([USER_CHANGE]).reads(), securityEvents: backendSiem.outbox, clock, pickupLog: () => undefined,
    });
    backendStarted.directoryPickup.stop();
    expect(backendStarted.pickupHealth.snapshot().lastSuccessAt).toEqual(new Date(WORLD_START));

    let eventMinute: number | undefined;
    for (let minute = 1; minute <= ALERT_AFTER_MINUTES + 2; minute += 1) {
      time = WORLD_START + minute * MINUTE;
      await vi.advanceTimersByTimeAsync(MINUTE);
      await backendSiem.dispatch();
      if (eventMinute === undefined && flowFailures(await backendSiem.received()).length > 0) eventMinute = minute;
    }
    expect(eventMinute).toBe(ALERT_AFTER_MINUTES);
    const failures = flowFailures(await backendSiem.received());
    expect(failures).toHaveLength(1);
    expect(refusalOf(failures[0])).toBe("stopped");
    expect(backendStarted.pickupHealth.snapshot().eventSentForSlot).toEqual(new Date(WORLD_START));
  });
});

describe("TS-F009-HLT-03 an outage raises no F-012 support alert", () => {
  it("the pick-up code uses nothing of F-012, and the outage's only alert is the Flow failure", async () => {
    const pickupFiles = readdirSync("services/bff/src/directory-access").map((file) => join("services/bff/src/directory-access", file));
    for (const file of [...pickupFiles, "services/bff/src/start-backend.ts"]) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/services\/background|support-alert|SupportAlert/);
    }
    const started = await startOutage("directory down");
    await runMinutes(started, 1, REFUSED_FROM_MINUTE, true);
    expect((await started.siem.alerts()).map((alert) => alert.rule)).toEqual(["flow_failure"]);
  });
});

describe("TS-F009-PRF-01 timings (informational, no budget)", () => {
  it("reports one read's duration and the time to confirm one request", async ({ annotate }) => {
    const started = await startAtS();
    const readStarted = performance.now();
    expect((await started.world.pickup.runNow()).kind).toBe("succeeded");
    const readMilliseconds = performance.now() - readStarted;

    const requests = 20;
    const asked = performance.now();
    for (let request = 0; request < requests; request += 1) {
      expect((await started.world.ask("/api/me", started.token)).reply.status).toBe(200);
    }
    const perRequestMilliseconds = (performance.now() - asked) / requests;
    await annotate(`PRF-01 read ${readMilliseconds.toFixed(1)} ms; per request (confirmation included) ${perRequestMilliseconds.toFixed(1)} ms`);
    expect(Number.isFinite(readMilliseconds) && Number.isFinite(perRequestMilliseconds)).toBe(true);
  });
});
