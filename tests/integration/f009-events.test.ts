// T042, TS-F009-EVT-01 (FR-011, NFR-SEC-L01, NFR-SEC-L02; SC-007): every access change the hub observes reaches the
// security monitoring mock as exactly one `permission.change`, with only the detail keys `flowId` and `action`, and no
// event holds an email address, a token or a seeded display name.
//
// What runs: the real backend start (`startBackend`), so the events go through the outbox the backend was given, as in
// the local landscape (T044). The directory is the scripted copy of CON-01's two reads (tests/support/f009-change-world.ts)
// holding the pack's own change records; F-008's dispatch job carries the outbox to the sys-011 mock. Each change is
// played, then one pick-up read runs, one schedule slot later on the hub clock. Synthetic data only.
import { readFileSync } from "node:fs";
import type { Server } from "node:https";
import { afterEach, describe, expect, it } from "vitest";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { startBackend, type StartedBackend } from "../../services/bff/src/start-backend";
import { changeRecords, ScriptedDirectory, seededNamesOf, WORLD_START, type ChangeRecord } from "../support/f009-change-world";
import { startSiemWorld, type SiemWorld } from "../support/f009-siem-world";

const PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const MINUTE = 60_000;

/** The `action` values one change record must produce: its account change and its changes to pick-up groups. */
function expectedActionsOf(change: ChangeRecord, pickupGroupIds: ReadonlySet<string>): string[] {
  const actions: string[] = [];
  if (change.before.accountEnabled !== change.after.accountEnabled) {
    actions.push(change.after.accountEnabled ? "account_enabled" : "account_disabled");
  }
  const before = new Set(change.before.groupIds.filter((groupId) => pickupGroupIds.has(groupId)));
  const after = new Set(change.after.groupIds.filter((groupId) => pickupGroupIds.has(groupId)));
  for (const groupId of before) if (!after.has(groupId)) actions.push(`group_removed:${groupId}`);
  for (const groupId of after) if (!before.has(groupId)) actions.push(`group_added:${groupId}`);
  return actions;
}

/** The detail string as key and value pairs, in order. */
function detailPairs(event: SecurityEvent): Array<[string, string]> {
  return String(event.detail).split(";").map((pair) => pair.split("=", 2) as [string, string]);
}

describe("TS-F009-EVT-01 every observed access change reaches the monitoring mock once", () => {
  let siem: SiemWorld | undefined;
  let started: StartedBackend | undefined;

  afterEach(async () => {
    const server: Server | undefined = started?.server;
    if (server) await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); });
    await siem?.stop();
    siem = undefined;
    started = undefined;
  });

  it("one permission.change per change, detail keys flowId and action only, no name, address or token", async () => {
    let time = WORLD_START;
    const clock = { now: () => new Date(time) };
    const changes = changeRecords();
    const directory = new ScriptedDirectory(changes);
    siem = await startSiemWorld(clock);
    started = await startBackend({
      profilePath: PROFILE_PATH, port: 0, certificatePath: ".local/tls/cert.pem", keyPath: ".local/tls/key.pem",
      pickupDirectory: directory.reads(), securityEvents: siem.outbox, clock, pickupLog: () => undefined,
    });

    const profile = JSON.parse(readFileSync(PROFILE_PATH, "utf8")) as { directoryPickup: { groupIds: string[]; everyMinutes: number } };
    const pickupGroupIds = new Set(profile.directoryPickup.groupIds);
    const expected: string[] = [];
    for (const change of changes) {
      // One slot later each time: a change is observed by the read after it, as on the schedule.
      time += profile.directoryPickup.everyMinutes * MINUTE;
      directory.apply(change);
      const run = await started.directoryPickup.runNow();
      expect(run.kind, `${change.changeId}: the read after the change`).toBe("succeeded");
      for (const action of expectedActionsOf(change, pickupGroupIds)) expected.push(`${change.directoryObjectId} ${action}`);
    }
    // Every change record kind that touches the hub is in the expected list: the test never passes on nothing.
    expect(expected.length).toBeGreaterThanOrEqual(changes.length);

    await siem.dispatch();
    const received = (await siem.received()).filter((event) => event.type === "permission.change");

    // Exactly one event per observed change: the same list, with no repeat and none missing.
    const seen = received.map((event) => `${event.user} ${detailPairs(event).find(([key]) => key === "action")?.[1]}`);
    expect([...seen].sort()).toEqual([...expected].sort());

    for (const event of received) {
      expect(detailPairs(event).map(([key]) => key)).toEqual(["flowId", "action"]);
      expect(detailPairs(event)[0][1]).toBe("directory-pickup");
    }

    // NFR-SEC-L01: ids only. No email address, no token, and none of the seeded names of the users who changed.
    const everyEvent = JSON.stringify(await siem.received());
    expect(everyEvent).not.toContain("@");
    expect(everyEvent).not.toContain("eyJ");
    for (const directoryObjectId of new Set(changes.map((change) => change.directoryObjectId))) {
      const names = seededNamesOf(directoryObjectId);
      expect(everyEvent).not.toContain(names.displayName);
      expect(everyEvent).not.toContain(names.userPrincipalName);
    }
  });
});
