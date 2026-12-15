// F-021 T106 (FR-016, FR-029, NFR-AVL-11; BE-19, SC-27, threat T-04): the one place that logs a commitment door call. Each call writes
// one JSON line to the backend log with the operation, the outcome and the request id, which is also the correlation id (the
// hub's X-Request-Id travels the whole path and is the one F-006's access log holds). The line has no parameter for a title,
// description, note, name, record id, query or body, so none can get in; the request id is written only if it is a plain
// identifier, as the access diagnostics do.
import type { CommitmentDoor, CommitmentOperation } from "./commitment-door-call";

const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;

export type CommitmentDoorLogWriter = (line: string) => void;

/** Standard output, as the sign-in log and the access diagnostics do. */
export const writeToStandardOutput: CommitmentDoorLogWriter = (line) => { process.stdout.write(`${line}\n`); };

/** The door, logged. A throwing door is logged as `failed` and its error goes on, so the server still answers as it did. */
export function loggedDoor(operation: CommitmentOperation, door: CommitmentDoor, write: CommitmentDoorLogWriter = writeToStandardOutput): CommitmentDoor {
  return async (services, call) => {
    const requestId = PLAIN_IDENTIFIER.test(call.requestId) ? call.requestId : "invalid";
    const line = (outcome: string, problem?: string) => write(JSON.stringify({
      source: "commitment-door", operation, outcome, ...(problem === undefined ? {} : { problem }), requestId, correlationId: requestId,
    }));
    try {
      const served = await door(services, call);
      line(served.kind === "problem" ? "problem" : served.kind, served.kind === "problem" ? served.problem.kind : undefined);
      return served;
    } catch (error) {
      line("failed");
      throw error;
    }
  };
}
