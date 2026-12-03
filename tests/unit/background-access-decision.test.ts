// T090 (FR-011, FR-025, FS-ACC-02; T-BG-01, SC-011): the background service decides its three job actions (manual
// trigger, send-back, discard) with F-006's decision, never with the caller kind. A job action is `edit` on the
// `configuration` class (A-09), so only `hub_administrator` may take it. Every refusal is written to the access log by
// the service identity with `door=background-service`, and sent as access.denied with the same door.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createFailureResult, createSuccessResult } from "../../connectors/shared/result";
import { createServiceCallContext } from "../../connectors/record-store/port";
import { createAccessDecisionSource } from "../../services/background/src/adapters/access-decision-source";
import type { JobAction } from "../../services/background/src/domain/ports/access-decision-source";
import { createAccessLog } from "../../services/bff/src/access/access-log";
import type { AccessEventFacts } from "../../services/bff/src/access/security-events";
import { seededGroupsOfRole, seededSettingsStore, seededUsersWithGroups } from "../support/seeded-access-settings";
import { startServiceHarness } from "../support/background-harness";

const JOB_ACTIONS: readonly JobAction[] = ["manual-trigger", "send-back", "discard"];

/** An access log and event list in memory, written only through the service identity, as the BFF's is. */
function recordingRefusalLog() {
  const entries: Array<Record<string, unknown>> = [];
  const events: AccessEventFacts[] = [];
  const accessLog = createAccessLog({
    store: {
      appendAccessLogEntry: async (_context, entry) => {
        entries.push({ ...entry });
        return createSuccessResult({ operation: "appendAccessLogEntry", value: { id: entry.id } });
      },
    },
    serviceContext: () => createServiceCallContext("srih-background", "test-only-service-token", { requestIdentifier: "req-background" }),
    newId: randomUUID,
  });
  return { entries, events, refusalLog: { accessLog, sendEvents: async (facts: AccessEventFacts) => { events.push(facts); } } };
}

describe("T-BG-01 mayTakeJobAction for every seeded user (FR-025)", () => {
  it("allows the three job actions exactly to holders of hub_administrator", async () => {
    const source = createAccessDecisionSource({ settingsStore: seededSettingsStore() });
    let allowed = 0;
    let refused = 0;
    for (const user of seededUsersWithGroups()) {
      for (const action of JOB_ACTIONS) {
        const decision = await source.mayTakeJobAction(user.groupIds, user.hubUserId, action);
        expect(decision.allowed, `${user.hubUserId} ${action}`).toBe(user.roles.includes("hub_administrator"));
        if (decision.allowed) allowed += 1; else refused += 1;
      }
    }
    // Both a grant and a refusal were seen, so neither answer is a constant.
    expect(allowed).toBeGreaterThan(0);
    expect(refused).toBeGreaterThan(0);
  });

  it("agrees with the answer key's edit outcome on the settings table for every seeded user", async () => {
    const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
      accessExpectations: { actionOutcomes: Array<{ hubUserId: string; action: string; kind: string; expected: string }> };
    };
    const rows = key.accessExpectations.actionOutcomes.filter((row) => row.action === "edit" && row.kind === "srih_settings");
    expect(rows.length).toBe(seededUsersWithGroups().length);
    const source = createAccessDecisionSource({ settingsStore: seededSettingsStore() });
    for (const row of rows) {
      const user = seededUsersWithGroups().find((candidate) => candidate.hubUserId === row.hubUserId)!;
      const decision = await source.mayTakeJobAction(user.groupIds, user.hubUserId, "manual-trigger");
      expect(decision.allowed ? "allowed" : "refused", row.hubUserId).toBe(row.expected);
    }
  });

  it("refuses a caller with no groups claim, and fails closed when the settings cannot be read", async () => {
    const administratorGroups = seededGroupsOfRole("hub_administrator");
    const source = createAccessDecisionSource({ settingsStore: seededSettingsStore() });
    expect(await source.mayTakeJobAction(undefined, "caller-1", "discard")).toMatchObject({ allowed: false, receipt: "role" });
    const down = createAccessDecisionSource({
      settingsStore: { listRecords: async () => createFailureResult({ operation: "listRecords", category: "unavailable", durationMilliseconds: 0, retryCount: 0 }) },
    });
    expect((await down.mayTakeJobAction(administratorGroups, "caller-1", "discard")).allowed).toBe(false);
  });

  it("logs a refusal with door=background-service, entry and access.denied event, and logs no grant", async () => {
    const { entries, events, refusalLog } = recordingRefusalLog();
    const source = createAccessDecisionSource({ settingsStore: seededSettingsStore(), refusalLog });
    const engagerGroups = seededGroupsOfRole("engager", true);
    await source.mayTakeJobAction(engagerGroups, "engager-1", "send-back");
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ actingUser: "engager-1", action: "job-action", outcome: "refused", receipt: "action" });
    expect(String(entries[0].detail)).toMatch(/^door=background-service;requestId=[0-9a-f-]{36}$/);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ door: "background-service", outcome: "refused", action: "job-action" });

    await source.mayTakeJobAction(seededGroupsOfRole("hub_administrator"), "admin-1", "send-back");
    expect(entries).toHaveLength(1);
  });
});

describe("T-BG-01 F-012's role parts run on the decision, not on the caller kind (US1 scenario 3, US2 scenario 8, SC-008)", () => {
  it("a caller of kind hub-administrator whose groups give no hub_administrator role is refused a manual start", async () => {
    const harness = await startServiceHarness();
    try {
      const notAdministrator = harness.verifier.issueToken("hub-administrator", "user-admin-2", seededGroupsOfRole("engager", true));
      const refused = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: notAdministrator });
      expect(refused.status).toBe(403);
      const started = await harness.call("POST", "/v1/jobs/synthetic-test-job/runs", { bearer: harness.bearer.administrator });
      expect(started.status).toBe(202);
    } finally {
      await harness.stop();
    }
  });

  it("no F-012 role-part test imports the test role check", () => {
    for (const path of ["tests/integration/background-trigger-rule.test.ts", "tests/integration/held-aside-actions.test.ts", "tests/integration/background-manual-trigger.test.ts", "tests/support/background-harness.ts"]) {
      expect(readFileSync(path, "utf8"), path).not.toContain("createTestRoleCheck");
    }
  });
});
