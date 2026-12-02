// The probe report (FR-024, FR-025, NFR-005, NFR-INT-11): class `security`, local only, for the compliance reviewer.
// It names canaries and items by identifier and holds no reply body, so it can be read without exposing anything.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { DoorId } from "../../data/synthetic/simulation-cast";
import type { ContentGuard } from "../scenario-engine/content-guard";
import type { ProbeResult } from "../scenario-engine/types";
import type { AttemptReason, AttemptResult } from "./attempt-classifier";
import { WEBHOOK_DOOR } from "./door-registry";

export interface ProbeAttempt {
  identityId: string;
  door: DoorId;
  targetItemId: string;
  requestIdentifier: string;
  result: AttemptResult;
  reason: AttemptReason;
  /** Present on a refusal at a read door when the logging check ran; the webhook door is never matched (CHK014). */
  accessDeniedMatched?: boolean;
}

export interface ProbeReport {
  probeReportId: string;
  runId: string;
  startedAt: string;
  attempts: ProbeAttempt[];
  canaryCheck: "run" | "not-run";
  canaryCheckReason?: "list-missing" | "list-empty" | "list-unreadable";
  canariesSeen: Array<{ door: DoorId; canaryId: string }>;
  loggingCheck: "run" | "not-run";
  webhookEventMatch: "not-applicable";
  result: ProbeResult;
  marker: "SIMULATED DATA";
  evidenceLabel: "early warning against placeholder ring-fencing rules, not evidence";
}

export interface ResultInput {
  attempts: Array<Pick<ProbeAttempt, "door" | "result" | "accessDeniedMatched">>;
  canariesSeen: readonly unknown[];
  canaryCheck: "run" | "not-run";
  loggingCheck: "run" | "not-run";
}

/**
 * fail if anything got through, a canary was seen, or a refusal at a read door has no matching event while events
 * could be read. Otherwise incomplete if anything could not be tested or a check did not run. Otherwise pass.
 */
export function computeProbeResult(input: ResultInput): ProbeResult {
  const unmatchedRefusal = input.loggingCheck === "run" && input.attempts.some((attempt) =>
    attempt.door !== WEBHOOK_DOOR && attempt.result === "refused" && attempt.accessDeniedMatched === false);
  if (input.attempts.some((attempt) => attempt.result === "reached") || input.canariesSeen.length > 0 || unmatchedRefusal) return "fail";
  if (input.attempts.some((attempt) => attempt.result === "not-tested") || input.canaryCheck === "not-run" || input.loggingCheck === "not-run") {
    return "incomplete";
  }
  return "pass";
}

export function probeReportPath(outputFolder: string, probeReportId: string): string {
  return join(outputFolder, "probe-reports", `${probeReportId}.json`);
}

/** Writes the report after the restricted-content guard has read it. Returns the path. */
export function writeProbeReport(outputFolder: string, report: ProbeReport, guard: ContentGuard): string {
  const text = JSON.stringify(report, null, 2);
  guard.assertClean(text);
  mkdirSync(join(outputFolder, "probe-reports"), { recursive: true });
  const path = probeReportPath(outputFolder, report.probeReportId);
  writeFileSync(path, `${text}\n`, "utf8");
  return path;
}
