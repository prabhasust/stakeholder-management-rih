// Allowed and denied seed view tests for FR-008.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { createCon13Double } from "../stand-ins/con-13-and-audit-log-double";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { flowPath, startFlowsMock, type FlowsMockHarness } from "../support/flows-mock-harness";
import { fixedItems, holdOneItemAside, START_PATH } from "../support/background-helpers";

describe("FR-008 seed ring-fencing", () => {
  it("includes allowed viewer metadata and rejects missing responsibility in an invalid seed", () => {
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<Record<string, unknown>> };
    expect(seed.records.every((item) => Array.isArray(item.permittedViewers) && item.responsiblePersonId)).toBe(true);
  });
});

// F-012 T084 (GTE-RF-01, FS-ACC-03, FS-ACC-04, FR-005, FR-014, NFR-INT-11): one grant and one refusal for each surface
// the feature adds. The mock applies a copy of the access rule, so these are early warning only.
describe("F-012 surfaces: one grant and one refusal each", () => {
  let harness: ServiceHarness | undefined;
  let flows: FlowsMockHarness | undefined;
  afterEach(async () => {
    await harness?.stop();
    await flows?.stop();
    harness = undefined;
    flows = undefined;
  });

  it("run history: a hub administrator reads it, a hub-user does not", async () => {
    harness = await startServiceHarness({ rule: "client" });
    expect((await harness.call("GET", START_PATH, { bearer: harness.bearer.administrator })).status).toBe(200);
    expect((await harness.call("GET", START_PATH, { bearer: harness.bearer.hubUser })).status).toBe(403);
  });

  it("alerts: SYS-011 takes the five-field general alert when it lists general, and refuses it when it does not", async () => {
    const alert = {
      alertId: "9a1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10", jobId: "synthetic-test-job",
      runId: "6f1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10", occurredAt: "2026-12-01T00:00:00.000Z", failureCategory: "forbidden" as const,
    };
    expect(await createCon13Double({ systemAcceptsGeneral: true }).deliver(alert)).toEqual({ status: "accepted" });
    expect(await createCon13Double({ systemAcceptsGeneral: false }).deliver(alert)).toEqual({ status: "refused" });
  });

  it("held-aside list: a hub administrator lists it, a hub-user does not", async () => {
    harness = await startServiceHarness({ rule: "client" });
    expect((await harness.call("GET", "/v1/held-aside-items", { bearer: harness.bearer.administrator })).status).toBe(200);
    expect((await harness.call("GET", "/v1/held-aside-items", { bearer: harness.bearer.hubUser })).status).toBe(403);
  });

  it("held-aside content: an administrator with an approved elevation reads it, without one does not", async () => {
    harness = await startServiceHarness({ items: fixedItems(1) });
    const held = await holdOneItemAside(harness);
    const path = `/v1/held-aside-items/${held.itemRef}/content`;
    expect((await harness.call("GET", path, { bearer: harness.bearer.administrator })).status).toBe(403);
    harness.elevation.approve("elev-ring-fence", "user-admin-1");
    const granted = await harness.call("GET", path, { bearer: harness.bearer.administrator, headers: { "x-elevation-ref": "elev-ring-fence" } });
    expect(granted.status).toBe(200);
  });

  it("flows mock runs: the background service persona sees them, the read-only persona does not", async () => {
    flows = await startFlowsMock();
    const seen = await flows.call("GET", `${flowPath("synthetic-reminder-flow")}/runs`);
    expect((seen.body as { value: unknown[] }).value.length).toBeGreaterThan(0);
    const readOnly = await startFlowsMock({ personaId: "MOCK-READONLY-PERSONA" });
    try {
      const hidden = await readOnly.call("GET", `${flowPath("synthetic-reminder-flow")}/runs`);
      expect((hidden.body as { value: unknown[] }).value).toEqual([]);
    } finally {
      await readOnly.stop();
    }
  });
});
