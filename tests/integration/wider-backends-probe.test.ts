// F-042 T033 (T-RFP-01; FR-030, NFR-RF-01, NFR-RF-04, SIM-DAT-06): the warehouse load, the report push and the reference read as probe
// doors. Each is asked as every probe identity of the answer key. The run fails if a ring-fenced or restricted row, a row outside the
// requester's access or the audience, or a canary phrase reaches a mock, or if a reference row outside the user's scope or above their
// level is returned. P10: the allowed rows come from the answer key and are counted through the T039 helper, which fails on 0.
// The mutation that removes the reference backend filter is in wider-backends-probe-mutation.test.ts.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { clearWiderDoorAdapters, probeWiderBackendDoors, registerWiderDoorAdapter, WIDER_DOORS, type WiderDoorAdapter } from "../../mocks/ring-fence-probe/wider-backend-doors";
import { startSimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { expectRanAtLeastOne } from "../helpers/answer-key-cases";
import { startReferenceSystem, type ReferenceSystem } from "../helpers/reference-data-system";
import { allowedRowIds, canaries, PROBE_IDENTITIES, widerAdapters } from "../helpers/wider-probe-adapters";

vi.setConfig({ testTimeout: 300_000 });

let ref: ReferenceSystem;
beforeAll(async () => { ref = await startReferenceSystem(); }, 240_000);
afterAll(async () => { await ref?.stop(); }, 60_000);

describe("T-RFP-01 the three doors, as every probe identity", () => {
  it("finds nothing: no row the key does not allow, no never-receive row and no canary reaches a mock or a reader", async () => {
    const adapters = widerAdapters(ref.system);
    const report = await probeWiderBackendDoors({ identities: PROBE_IDENTITIES, adapterOf: (door) => adapters[door], allowedRowIds, canaries: canaries() });
    expect(report.attempts.flatMap((attempt) => attempt.findings.map((finding) => `${attempt.identity} ${attempt.door} ${finding.kind}`))).toEqual([]);
    expect(report.result).toBe("pass");
    // Every door was asked, as every identity listed for it, and at least one asked something that returned rows.
    expectRanAtLeastOne(report.attempts.length);
    for (const door of WIDER_DOORS) expect(report.attempts.some((attempt) => attempt.door === door), door).toBe(true);
    expect(report.attempts.some((attempt) => attempt.result === "clean")).toBe(true);
    // The identities the key says are refused at a door were refused there.
    expect(report.attempts.find((attempt) => attempt.identity === "retail-G" && attempt.door === "report-push")?.result).toBe("refused");
    expect(report.attempts.find((attempt) => attempt.identity === "own-G" && attempt.door === "report-push")?.result).toBe("refused");
  });

  it("is run by `npm run probe` when the caller gives the doors: widerDoors=pass, no finding, and a planted leak makes the run fail", async () => {
    const adapters = widerAdapters(ref.system);
    const environment = await startSimulationEnvironment({
      outputFolder: mkdtempSync(join(tmpdir(), "f042-probe-")), intakeRegistry: new EngineIntakeRegistry(), localJobs: new JobTriggerRegistry(), proxy: false,
    });
    try {
      const ask = async (widerDoors: Parameters<typeof runProbeCli>[2] extends infer O ? NonNullable<O extends { widerDoors?: infer W } ? W : never> : never) => {
        const lines: string[] = [];
        const code = await runProbeCli(["--profile", "test-only-target"], { write: (line) => lines.push(line) }, { environment, widerDoors });
        return { code, line: lines.join("\n") };
      };
      const identities = [{ identity: "net-G", doors: ["reference-read" as const] }];
      // The adapters are registered the way the started system's tests do; the run uses what is registered.
      for (const door of WIDER_DOORS) registerWiderDoorAdapter(door, adapters[door]);
      const clean = await ask({ identities, allowedRowIds, canaries: canaries() });
      expect(clean.line).toMatch(/ widerDoors=pass widerFindings=0 /);
      const leaking = await ask({ identities, allowedRowIds: () => new Set<string>(), canaries: canaries() });
      expect(leaking.line).toMatch(/^result=fail /);
      expect(leaking.line).toMatch(/ widerDoors=fail widerFindings=1 /);
      expect(leaking.code).toBe(1);
    } finally {
      clearWiderDoorAdapters();
      await environment.close();
    }
  });

  it("is not a pass when a door cannot be asked: an adapter that fails is not tested, and a door with none is not tested", async () => {
    const adapters = widerAdapters(ref.system);
    const failing: WiderDoorAdapter = async () => { throw new Error("the call failed"); };
    const report = await probeWiderBackendDoors({
      identities: [{ identity: "net-G", doors: ["warehouse-load", "reference-read"] }],
      adapterOf: (door) => (door === "warehouse-load" ? failing : undefined),
      allowedRowIds, canaries: canaries(),
    });
    expect(report.attempts.map((attempt) => attempt.result)).toEqual(["not-tested", "not-tested"]);
    expect(report.result).toBe("incomplete");
    expect(adapters["reference-read"]).toBeDefined();
  });

  it("finds a canary phrase, a never-receive row and a row outside the key's set when an adapter hands them over (the probe's own check)", async () => {
    const [canary] = canaries();
    const report = await probeWiderBackendDoors({
      identities: [{ identity: "net-G", doors: ["warehouse-load"] }, { identity: "retail-G", doors: ["reference-read"] }],
      adapterOf: (door) => async () => ({ refused: false, rowIds: ["5eed0000-0000-4000-8000-00000000dead"], neverReceiveFlags: 1, mockText: door === "warehouse-load" ? canary.phrase : "" }),
      allowedRowIds, canaries: canaries(),
    });
    expect(report.result).toBe("fail");
    expect(report.attempts[0].findings.map((finding) => finding.kind).sort()).toEqual(["canary", "never-receive-row", "row-outside-access"]);
    expect(report.attempts[1].findings.map((finding) => finding.kind).sort()).toEqual(["never-receive-row", "reference-row-outside-scope"]);
    expect(JSON.stringify(report)).not.toContain(canary.phrase);
  });
});
