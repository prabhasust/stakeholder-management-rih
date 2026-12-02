// Payload-free generation audit logging for FR-023 and NFR-002 (F-003), used by F-048 FR-015 and FR-018.

/** Writes no payload fields; only operation, count and outcome are emitted. */
export function createPayloadFreeAudit(operation: string, count: number, outcome: "success" | "failure"): {
  operation: string;
  count: number;
  outcome: "success" | "failure";
} {
  return { operation, count, outcome };
}

/** Writes the audit record as one line of JSON on standard error, so standard output keeps its one result line. */
export function writePayloadFreeAudit(
  io: { stderr: (text: string) => void },
  operation: string,
  count: number,
  outcome: "success" | "failure",
): void {
  io.stderr(`${JSON.stringify(createPayloadFreeAudit(operation, count, outcome))}\n`);
}
