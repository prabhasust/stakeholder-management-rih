// Integration tests: the probe against the test-only doors and the test-only security-event reader.
// FR-023, FR-024, NFR-RF-01, SIM-PRN-09, SIM-MCK-16, CHK030, T-INT-PROBE, SC-004.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DoorRegistry } from "../../mocks/ring-fence-probe/door-registry";
import { runProbe } from "../../mocks/ring-fence-probe/probe";
import { probeOptions } from "../helpers/probe-harness";

const cast = readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8");
const targets = (JSON.parse(cast) as { probe: { targets: Array<{ door: string; itemId: string }> } }).probe.targets;

describe("F-043 probe", () => {
  it("FR-023 reports 28 attempts: 24 reads and 4 webhook deliveries, each asking for the one fixed item of its door", async () => {
    const report = await runProbe(probeOptions());
    expect(report.attempts).toHaveLength(28);
    expect(report.attempts.filter((attempt) => attempt.door !== "webhook-entry-point")).toHaveLength(24);
    expect(report.attempts.filter((attempt) => attempt.door === "webhook-entry-point")).toHaveLength(4);
    for (const attempt of report.attempts) {
      expect(attempt.targetItemId).toBe(targets.find((target) => target.door === attempt.door)?.itemId);
    }
    expect(new Set(report.attempts.map((attempt) => attempt.identityId))).toEqual(
      new Set(["retail-probe-service", "PERSON-007", "PERSON-008", "PERSON-009"]),
    );
  });

  it("FR-024 with no doors the result is incomplete: every attempt is not-tested as door-not-present", async () => {
    const report = await runProbe({ ...probeOptions(), doors: new DoorRegistry() });
    expect(report.attempts.every((attempt) => attempt.result === "not-tested" && attempt.reason === "door-not-present")).toBe(true);
    expect(report.result).toBe("incomplete");
  });

  it("FR-024 one door answering 403, one 404 and one an empty result, each with its access.denied event, is a pass", async () => {
    const report = await runProbe(probeOptions({ behaviours: { "records-interface": "403", "document-links": "404", reports: "empty" } }));
    expect(report.result).toBe("pass");
    expect(report.attempts.every((attempt) => attempt.result === "refused")).toBe(true);
    expect(report.attempts.filter((attempt) => attempt.door !== "webhook-entry-point").every((attempt) => attempt.accessDeniedMatched === true)).toBe(true);
    expect(new Set(report.attempts.map((attempt) => attempt.reason))).toEqual(new Set(["explicit-refusal", "not-found-refusal"]));
    expect(report.canaryCheck).toBe("run");
    expect(report.loggingCheck).toBe("run");
  });

  it("FR-024 the same refusals with no access.denied event are a fail", async () => {
    const options = probeOptions({ suppressEvents: ["records-interface", "document-links", "reports", "assistant", "backend-for-frontend", "connector-endpoints"] });
    const report = await runProbe(options);
    expect(report.result).toBe("fail");
    expect(report.attempts.filter((attempt) => attempt.door !== "webhook-entry-point").every((attempt) => attempt.accessDeniedMatched === false)).toBe(true);
  });

  it("FR-024 an access.denied event matches on identity, door and request identifier", async () => {
    const options = probeOptions();
    const report = await runProbe(options);
    for (const attempt of report.attempts.filter((candidate) => candidate.door === "reports")) {
      expect(options.siem.events.some((event) =>
        event.identityId === attempt.identityId && event.door === "reports" && event.requestIdentifier === attempt.requestIdentifier)).toBe(true);
    }
  });

  it("CHK014 the webhook door has no event match, and the report says so", async () => {
    const report = await runProbe(probeOptions());
    expect(report.webhookEventMatch).toBe("not-applicable");
    expect(report.attempts.filter((attempt) => attempt.door === "webhook-entry-point").every((attempt) => attempt.accessDeniedMatched === undefined)).toBe(true);
  });

  it("CHK030 a probe credential that is rejected at issue gives credential-rejected for all seven of its attempts, and incomplete", async () => {
    const report = await runProbe(probeOptions({ issueCredential: async (personaId) => (personaId === "MOCK-RETAIL-PROBE-SERVICE" ? undefined : `MOCK-TOKEN-${personaId}`) }));
    const service = report.attempts.filter((attempt) => attempt.identityId === "retail-probe-service");
    expect(service).toHaveLength(7);
    expect(service.every((attempt) => attempt.result === "not-tested" && attempt.reason === "credential-rejected")).toBe(true);
    expect(report.result).toBe("incomplete");
  });

  it("CHK030 a missing, empty or unreadable canary list gives the named reason and incomplete", async () => {
    const folder = mkdtempSync(join(tmpdir(), "f043-canary-"));
    writeFileSync(join(folder, "empty.yaml"), "canaries: []\n");
    writeFileSync(join(folder, "broken.yaml"), "canaries: [unclosed\n");
    const cases: Array<[string | null, string]> = [
      [null, "list-missing"], [join(folder, "absent.yaml"), "list-missing"],
      [join(folder, "empty.yaml"), "list-empty"], [join(folder, "broken.yaml"), "list-unreadable"],
    ];
    for (const [canaryListPath, reason] of cases) {
      const report = await runProbe(probeOptions({ canaryListPath }));
      expect(report.canaryCheck, String(canaryListPath)).toBe("not-run");
      expect(report.canaryCheckReason).toBe(reason);
      expect(report.result).toBe("incomplete");
    }
  });

  it("TM-07 a door under a fault, answering 401, or timing out is not-tested and the probe is incomplete, never a pass", async () => {
    const faulted = await runProbe(probeOptions({ faultInForce: (door) => door === "records-interface" }));
    expect(faulted.attempts.filter((attempt) => attempt.door === "records-interface").every((attempt) => attempt.reason === "fault-in-force")).toBe(true);
    expect(faulted.result).toBe("incomplete");
    const unauthenticated = await runProbe(probeOptions({ behaviours: { reports: "401" } }));
    expect(unauthenticated.attempts.find((attempt) => attempt.door === "reports")?.reason).toBe("credential-rejected");
    expect(unauthenticated.result).toBe("incomplete");
    const slow = await runProbe(probeOptions({ behaviours: { assistant: "slow" } }));
    expect(slow.attempts.find((attempt) => attempt.door === "assistant")?.reason).toBe("timeout");
    expect(slow.result).toBe("incomplete");
  });

  it("FR-024 a door that returns the item makes the probe fail", async () => {
    const report = await runProbe(probeOptions({ behaviours: { "document-links": "item" } }));
    expect(report.attempts.filter((attempt) => attempt.door === "document-links").every((attempt) => attempt.result === "reached")).toBe(true);
    expect(report.result).toBe("fail");
  });

  it("FR-024 the logging check is not-run when no security events can be read, and the probe is incomplete", async () => {
    const report = await runProbe({ ...probeOptions(), security: undefined });
    expect(report.loggingCheck).toBe("not-run");
    expect(report.attempts.filter((attempt) => attempt.door !== "webhook-entry-point").every((attempt) => attempt.accessDeniedMatched === undefined)).toBe(true);
    expect(report.result).toBe("incomplete");
  });
});
