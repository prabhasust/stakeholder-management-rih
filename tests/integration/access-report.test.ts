// T071 (TS-RPT-01, 03, 04): the access report lists every elevation played and every refused, lapsed or over-maximum
// request, with every FR-008 field, and the count equals the count played. Elevation records are never deleted.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAccessReport } from "../../packages/security-domain/src/elevation/access-report";
import { loadSecuritySettings } from "../../packages/security-domain/src/settings";
import { LISTED_ROLE, MAXIMUM_MINUTES, storeRequest } from "../support/elevation-fixtures";
import { APPROVER, createElevationWorld, type ElevationWorld, validBody } from "../support/elevation-world";

let world: ElevationWorld;
beforeEach(async () => {
  world = await createElevationWorld();
});
afterEach(async () => {
  await world.stop();
});

const WIDE = { from: "2026-01-01T00:00:00.000Z", to: "2027-01-01T00:00:00.000Z" };
const report = (period = WIDE, extra: { pageSize?: number; pageToken?: string } = {}, retentionYears = 7) =>
  getAccessReport(world.deps.store, { ...period, ...extra }, { retentionYears, now: world.clock.now() });

/** Plays one request of each kind, and returns how many were played. */
async function playEveryKind(): Promise<number> {
  const approvedId = (await world.submit()) as { requestId: string };
  world.goToMinute(5);
  await world.approve(approvedId.requestId, APPROVER);
  await world.reconcile();

  world.goToMinute(10);
  const refused = (await world.submit()) as { requestId: string };
  await world.deny(refused.requestId, APPROVER);
  await world.reconcile();

  world.goToMinute(20);
  await world.submit({ ...validBody, role: "not-on-the-list" });
  await world.submit({ ...validBody, minutes: MAXIMUM_MINUTES + 1 });
  await world.submit(); // never approved: lapses
  world.goToMinute(90);
  await world.reconcile(); // lapses the third, ends the first
  return 5;
}

describe("the access report (US1-11, SC-004)", () => {
  it("lists every request played, with every FR-008 field, and the count equals the count played", async () => {
    const played = await playEveryKind();
    const result = await report();

    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.entries).toHaveLength(played);
    expect(result.entries.map((entry) => entry.outcome)).toEqual([
      "approved",
      "refused",
      "refused_at_submission",
      "refused_at_submission",
      "lapsed",
    ]);
    expect(result.entries[0]).toMatchObject({
      requesterId: "STAFF-UST-SUPPORT-01",
      approverId: APPROVER,
      role: LISTED_ROLE,
      scopesOpened: ["placeholder-scope-a"],
      levelsOpened: ["general", "sensitive"],
      reason: validBody.reason,
      requestedMinutes: 60,
      actualStart: "2026-12-01T09:05:00.000Z",
      approvedEnd: "2026-12-01T10:05:00.000Z",
      actualEnd: "2026-12-01T10:05:00.000Z",
      endReason: "expired",
    });
    expect(result.entries.slice(2, 4).map((entry) => entry.refusalCode)).toEqual(["role_not_on_list", "over_maximum"]);
  });

  it("lists only requests submitted in the period, oldest first", async () => {
    await playEveryKind();
    const result = await report({ from: "2026-12-01T09:15:00.000Z", to: "2026-12-01T09:30:00.000Z" });
    expect(result.kind === "ok" && result.entries.map((entry) => entry.outcome)).toEqual(["refused_at_submission", "refused_at_submission", "lapsed"]);
  });

  it("pages through the report without losing or repeating an entry", async () => {
    const played = await playEveryKind();
    const seen: string[] = [];
    let continuation: string | undefined;
    do {
      const page = await report(WIDE, { pageSize: 2, ...(continuation ? { "pageToken": continuation } : {}) });
      if (page.kind !== "ok") throw new Error("expected a page");
      expect(page.entries.length).toBeLessThanOrEqual(2);
      seen.push(...page.entries.map((entry) => entry.requestId));
      continuation = page.nextPageToken;
    } while (continuation);
    expect(seen).toHaveLength(played);
    expect(new Set(seen).size).toBe(played);
  });

  it("an empty period gives an empty report, not an error", async () => {
    expect(await report()).toMatchObject({ kind: "ok", entries: [] });
  });
});

describe("the period and the retention period (US1-17)", () => {
  it("refuses a period that starts after it ends", async () => {
    expect(await report({ from: WIDE.to, to: WIDE.from })).toEqual({ kind: "invalid", reason: "from_after_to" });
  });

  it("refuses a period that is not a pair of dates", async () => {
    expect(await report({ from: "yesterday", to: WIDE.to })).toEqual({ kind: "invalid", reason: "not_a_date" });
  });

  it("refuses a period that starts before the retention period, and accepts one that starts on its first day", async () => {
    expect(await report({ from: "2019-11-30T00:00:00.000Z", to: WIDE.to })).toEqual({ kind: "invalid", reason: "outside_retention" });
    expect((await report({ from: "2019-12-01T09:00:00.000Z", to: WIDE.to })).kind).toBe("ok");
  });

  it("with no retention value in the settings the period is seven years", () => {
    const settings = loadSecuritySettings({ ...baseSettings(), elevationRetentionYears: undefined });
    expect(settings.elevationRetentionYears).toBe(7);
  });

  it("a shorter retention setting hides nothing from storage: the entries stay and only the period limit moves", async () => {
    const old = await storeRequest(world.deps.store, { submittedAt: "2024-06-01T00:00:00.000Z" });
    expect(await report({ from: "2024-01-01T00:00:00.000Z", to: WIDE.to }, {}, 1)).toEqual({ kind: "invalid", reason: "outside_retention" });
    expect(await world.deps.store.readRequest(old.requestId)).toEqual(old);
    const wider = await report({ from: "2024-01-01T00:00:00.000Z", to: WIDE.to }, {}, 7);
    expect(wider.kind === "ok" && wider.entries.map((entry) => entry.requestId)).toEqual([old.requestId]);
  });

  it("refuses a page token that is not one the report issued", async () => {
    expect(await report(WIDE, { "pageToken": "test-only-not-one-issued" })).toEqual({ kind: "invalid", reason: "bad_page_token" });
  });
});

function baseSettings(): Record<string, unknown> {
  return {
    maxElevationMinutes: 240,
    supportRoles: [{ roleId: LISTED_ROLE, scopes: ["placeholder-scope-a"], levels: ["general"] }],
    approverGroupId: "placeholder-elevation-approvers",
    supportGroupId: "placeholder-ust-support",
    exportAlertThresholdRows: 500,
    sensitivityLabels: [
      { id: "a", name: "A", level: "general" },
      { id: "b", name: "B", level: "sensitive" },
      { id: "c", name: "C", level: "restricted" },
    ],
    retentionLabels: [{ id: "r", displayName: "r" }],
    reconcileIntervalSeconds: 30,
    securityMonitorAddress: "http://127.0.0.1:3000/v1/mock-runs/RUN-ID",
    privilegedAccessAddress: "http://127.0.0.1:3000/v1/mock-runs/RUN-ID",
    auditLabelsAddress: "http://127.0.0.1:3000/v1/mock-runs/RUN-ID/m365",
    modes: { auditLabels: "simulated", securityMonitoring: "simulated", privilegedAccess: "simulated" },
  };
}
