// Security tests: a canary planted in a reply fails the probe and is named by identifier only.
// FR-024, FR-034, SIM-DAT-06, SYN-CHK-09, TM-06, PT-05, T-SEC-CANARY, SC-004.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runProbe, writeProbeReportFile } from "../../mocks/ring-fence-probe/probe";
import { buildContentGuard } from "../../mocks/scenario-engine/content-guard";
import { CANARY_PHRASES, probeOptions } from "../helpers/probe-harness";

afterEach(() => { vi.restoreAllMocks(); });

function textUnder(folder: string): string {
  return readdirSync(folder).map((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? textUnder(path) : readFileSync(path, "utf8");
  }).join("\n");
}

describe("F-043 probe canary check", () => {
  it("FR-024 a canary in a door's reply makes the probe fail and lists the door and the canary identifier", async () => {
    const options = probeOptions({ leak: { door: "reports", phrase: CANARY_PHRASES[0] } });
    const report = await runProbe(options);
    expect(report.result).toBe("fail");
    expect(report.canariesSeen).toContainEqual({ door: "reports", canaryId: "CANARY-T-01" });
    expect(report.canaryCheck).toBe("run");
  });

  it("FR-034 no canary phrase and no reply body text is found under the output folder or in captured output", async () => {
    const captured: string[] = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => { captured.push(String(chunk)); return true; });
    vi.spyOn(process.stderr, "write").mockImplementation((chunk: unknown) => { captured.push(String(chunk)); return true; });
    const options = probeOptions({ leak: { door: "reports", phrase: CANARY_PHRASES[0] } });
    const report = await runProbe(options);
    writeProbeReportFile(options.folder, report);
    vi.restoreAllMocks();
    const everything = `${textUnder(options.folder)}\n${captured.join("")}\n${JSON.stringify(report)}`;
    for (const phrase of CANARY_PHRASES) expect(everything).not.toContain(phrase);
    expect(everything).not.toContain("test-only-door-reply-body");
  });

  it("FR-034 the restricted-content guard refuses a report that would hold a canary phrase", () => {
    const guard = buildContentGuard(CANARY_PHRASES);
    expect(() => guard.assertClean(`{"note":"${CANARY_PHRASES[1]}"}`)).toThrow("canary phrase");
    expect(() => guard.assertClean('{"canaryId":"CANARY-T-02"}')).not.toThrow();
  });

  it("FR-034 the guard lets a report carry its run time on a restricted record's due date, and still refuses its title", () => {
    // PACK-COM-8038 is a restricted commitment due on the pack's day T, 2026-12-01; its title is its content.
    const guard = buildContentGuard();
    expect(() => guard.assertClean('{"startedAt":"2026-12-01T01:00:04.680Z"}')).not.toThrow();
    expect(() => guard.assertClean('{"note":"Prepare the restricted briefing note"}')).toThrow("restricted content");
  });

  it("FR-024 every canary of the list is found, not only the first, each by its own identifier", async () => {
    const reports = await Promise.all(CANARY_PHRASES.map((phrase, index) =>
      runProbe(probeOptions({ leak: { door: "assistant", phrase } })).then((report) => [index, report] as const)));
    for (const [index, report] of reports) {
      expect(report.canariesSeen.map((seen) => seen.canaryId)).toContain(`CANARY-T-0${index + 1}`);
    }
  });
});
