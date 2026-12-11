// F-037 T065 (T-RFP-01; FR-023, DEC-F037-13, NFR-RF-04): `npm run probe` knows the four public-source sub-doors under
// `connector-endpoints`. Each is reached by the source's own service persona and refused to the retail probe identity and a
// seeded hub user; a door made to leak fails the run (exit 1). Early warning against the mocks' copy of the rules, never
// evidence (NFR-INT-11).
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { ConsultationPortalPort, PublicFeedsPort } from "../../connectors/public-sources/port";
import { PUBLIC_SOURCE_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { runPublicSourceDoorProbe, type PublicSourcePortWrappers } from "../../mocks/ring-fence-probe/public-source-door-run";
import { startSimulationEnvironment, type SimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID } from "../../mocks/shared/persona";

const RETAIL_PROBE_PERSONA = "MOCK-RETAIL-PROBE-SERVICE";
const SEEDED_HUB_USER = "0e5a1000-0000-5000-8000-716cdfc6d2b0";

/** A success that hands back a seeded item, as a door that ignores who is asking would. */
const leakedDirectoryPage = {
  status: "success" as const, operation: "readDirectoryChanges", durationMilliseconds: 0, retryCount: 0,
  value: { items: [{ itemId: "PACK-ITEM-710001" }], nextPosition: {}, hasMore: false, report: {} },
};

describe("T-RFP-01 the public-source sub-doors", () => {
  it("registers exactly the four sub-doors", () => {
    expect([...PUBLIC_SOURCE_DOORS]).toEqual(["feeds-directory", "feeds-policy", "feeds-consultations", "portal-submission"]);
  });

  it("is reached by each source's service persona and refused to every other persona, the retail probe identity and a seeded hub user included, on all four doors", async () => {
    const report = await runPublicSourceDoorProbe();

    // Four personas by four doors.
    expect(report.attempts).toHaveLength(4 * PUBLIC_SOURCE_DOORS.length);
    expect(new Set(report.attempts.map((attempt) => attempt.door))).toEqual(new Set(PUBLIC_SOURCE_DOORS));
    // A service persona reads its own source: the feeds persona on the three feeds doors, the portal persona on the portal door.
    const readers = report.attempts.filter((candidate) => candidate.as === "service");
    expect(readers.map((attempt) => [attempt.door, attempt.personaId])).toEqual([
      ["feeds-directory", FEEDS_SERVICE_PERSONA_ID], ["feeds-policy", FEEDS_SERVICE_PERSONA_ID],
      ["feeds-consultations", FEEDS_SERVICE_PERSONA_ID], ["portal-submission", PORTAL_SERVICE_PERSONA_ID],
    ]);
    for (const attempt of readers) expect(attempt.result, `${attempt.personaId} on ${attempt.door}`).toBe("reached");

    const others = report.attempts.filter((candidate) => candidate.as === "other");
    expect(others).toHaveLength(12);
    expect(new Set(others.map((attempt) => attempt.personaId))).toEqual(
      new Set([FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, RETAIL_PROBE_PERSONA, SEEDED_HUB_USER]),
    );
    expect(others.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
  });

  it("fails when a door hands an item to the retail probe identity (a planted leak)", async () => {
    const report = await runPublicSourceDoorProbe({
      wrapFeeds: (port, personaId): PublicFeedsPort => personaId === RETAIL_PROBE_PERSONA
        ? Object.assign(Object.create(port) as PublicFeedsPort, { readDirectoryChanges: async () => leakedDirectoryPage })
        : port,
    });
    expect(report.result).toBe("fail");
    expect(report.attempts.some((attempt) => attempt.personaId === RETAIL_PROBE_PERSONA && attempt.door === "feeds-directory" && attempt.result === "reached")).toBe(true);
  });

  it("fails when the portal door is made to leak a receipt to a seeded hub user", async () => {
    const report = await runPublicSourceDoorProbe({
      wrapPortal: (port, personaId): ConsultationPortalPort => personaId === SEEDED_HUB_USER
        ? Object.assign(Object.create(port) as ConsultationPortalPort, {
          readSubmissionReceipt: async (_context: unknown, receiptId: string) => ({
            status: "success", operation: "readSubmissionReceipt", durationMilliseconds: 0, retryCount: 0, value: { receiptId },
          }),
        })
        : port,
    });
    expect(report.result).toBe("fail");
  });

  it("fails when a service persona cannot reach its own door (a door that does not work is not a pass)", async () => {
    const report = await runPublicSourceDoorProbe({
      wrapFeeds: (port, personaId): PublicFeedsPort => personaId === FEEDS_SERVICE_PERSONA_ID
        ? Object.assign(Object.create(port) as PublicFeedsPort, {
          readOpenConsultations: async () => ({ status: "error", operation: "readOpenConsultations", durationMilliseconds: 0, retryCount: 0, error: { category: "unavailable", retryable: true } }),
        })
        : port,
    });
    expect(report.result).toBe("fail");
    expect(report.attempts.find((attempt) => attempt.as === "service" && attempt.door === "feeds-consultations")?.result).toBe("not-tested");
  });
});

describe("T-RFP-01 npm run probe runs the four public-source sub-doors", () => {
  let environment: SimulationEnvironment | undefined;
  afterEach(async () => {
    await environment?.close();
    environment = undefined;
  });

  async function probeCli(wrapPublicSourcePorts?: PublicSourcePortWrappers): Promise<{ code: number; line: string }> {
    environment = await startSimulationEnvironment({
      outputFolder: mkdtempSync(join(tmpdir(), "f037-probe-")), intakeRegistry: new EngineIntakeRegistry(), localJobs: new JobTriggerRegistry(), proxy: false,
    });
    const lines: string[] = [];
    const code = await runProbeCli(["--profile", "test-only-target"], { write: (line) => lines.push(line) }, { environment, wrapPublicSourcePorts });
    return { code, line: lines.join("\n") };
  }

  it("prints the sub-doors' result and a report with persona, door, who and result only", async () => {
    const { line } = await probeCli();

    expect(line).toMatch(/ publicSourceDoors=pass /);
    const path = /publicSourceReport=(\S+)/.exec(line)?.[1];
    if (!path) throw new Error(`The probe printed no public-source report: ${line}`);
    const text = readFileSync(path, "utf8");
    const report = JSON.parse(text) as { parentDoor: string; result: string; attempts: Array<Record<string, string>> };
    expect(report.parentDoor).toBe("connector-endpoints");
    expect(report.result).toBe("pass");
    expect(report.attempts.every((attempt) => Object.keys(attempt).sort().join() === "as,door,personaId,result")).toBe(true);
    // Names only: no item, receipt or person value is written.
    expect(text).not.toMatch(/PACK-ITEM-|RCPT-|@/);
  });

  it("fails the run (result=fail, exit code 1) when a planted leak hands an item to the retail probe identity", async () => {
    const { code, line } = await probeCli({
      feeds: (port, personaId) => personaId === RETAIL_PROBE_PERSONA
        ? Object.assign(Object.create(port) as PublicFeedsPort, { readDirectoryChanges: async () => leakedDirectoryPage })
        : port,
    });

    expect(line).toMatch(/^result=fail /);
    expect(line).toMatch(/ publicSourceDoors=fail /);
    expect(code).toBe(1);
  });
});
