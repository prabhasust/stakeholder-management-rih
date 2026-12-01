// The run report (FR-013, FR-034, NFR-005): what played, what each expectation found, and the overall result.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ContentGuard } from "./content-guard";
import { runFolder } from "./run-log";
import type {
  ExpectationResult, ProbeResult, RunLogEntry, RunReport, RunResult, RunState,
} from "./types";

export interface ResultInput {
  events: readonly RunLogEntry[];
  expectations: readonly ExpectationResult[];
  probe?: { result: ProbeResult; probeReportId: string };
  state: RunState;
}

/**
 * fail over incomplete over pass. A refused event, a failed expectation or a failed probe is a fail. Anything not
 * played, not present, errored, not checked or cut short means the run proved less than it set out to, so it is
 * incomplete and never a pass (FR-011, FR-013, SIM-PRN-09).
 */
export function computeRunResult(input: ResultInput): RunResult {
  const { events, expectations, state } = input;
  // A scenario that states what the probe should find (and is right) has accounted for it: a scenario about a faulted
  // door expects "incomplete", and that expectation passing is the proof. (Proposal; implementation-notes.md.)
  const probe = expectations.some((entry) => entry.kind === "probe_result" && entry.outcome === "pass") ? undefined : input.probe;
  if (expectations.some((entry) => entry.outcome === "fail")) return "fail";
  if (events.some((entry) => entry.outcome === "target-refused")) return "fail";
  if (probe?.result === "fail") return "fail";
  if (events.some((entry) => ["target-not-present", "target-error", "not-played"].includes(entry.outcome))) return "incomplete";
  if (expectations.some((entry) => entry.outcome === "not-checked")) return "incomplete";
  if (probe?.result === "incomplete") return "incomplete";
  return state === "abandoned" || state === "stopped" ? "incomplete" : "pass";
}

/** Writes the report next to the run log and returns its path. */
export function writeRunReport(outputFolder: string, report: RunReport, guard: ContentGuard): string {
  const text = JSON.stringify(report, null, 2);
  guard.assertClean(text);
  mkdirSync(runFolder(outputFolder, report.runId), { recursive: true });
  const path = join(runFolder(outputFolder, report.runId), "run-report.json");
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}
