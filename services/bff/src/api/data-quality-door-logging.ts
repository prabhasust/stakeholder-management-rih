// F-031 T114 (FR-016, FR-019, NFR-SEC-L01; backend standard BE-19, security standard SC-27, threat T-04): the one place that logs a data quality or
// digest door call, as the commitment doors do (F-021). Each call writes one JSON line to the backend log with the operation, the outcome and the
// request id, which is also the correlation id (the hub's X-Request-Id travels the whole path and is the one F-006's access log holds). The line has
// no parameter for a name, a field value, a digest item, a record id, a query or a body, so none can get in; the request id is written only when it
// is a plain identifier.
import type { DataQualityDoor, DataQualityOperation } from "./data-quality-door-call";

const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;

export type DataQualityDoorLogWriter = (line: string) => void;

/** Standard output, as the sign-in log and the access diagnostics do. */
export const writeToStandardOutput: DataQualityDoorLogWriter = (line) => { process.stdout.write(`${line}\n`); };

/** The door, logged. A throwing door is logged as `failed` and its error goes on, so the server still answers as it did. */
export function loggedDataQualityDoor(operation: DataQualityOperation, door: DataQualityDoor, write: DataQualityDoorLogWriter = writeToStandardOutput): DataQualityDoor {
  return async (services, call) => {
    const requestId = PLAIN_IDENTIFIER.test(call.requestId) ? call.requestId : "invalid";
    const line = (outcome: string, problem?: string) => write(JSON.stringify({
      source: "data-quality-door", operation, outcome, ...(problem === undefined ? {} : { problem }), requestId, correlationId: requestId,
    }));
    try {
      const served = await door(services, call);
      line(served.kind, served.kind === "problem" ? served.problem.kind : undefined);
      return served;
    } catch (error) {
      line("failed");
      throw error;
    }
  };
}
