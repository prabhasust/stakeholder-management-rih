// Payload-free generation audit logging for FR-023 and NFR-002.

/** Writes no payload fields; only operation, count and outcome are emitted. */
export function createPayloadFreeAudit(operation: string, count: number, outcome: "success" | "failure"): {
  operation: string;
  count: number;
  outcome: "success" | "failure";
} {
  return { operation, count, outcome };
}
