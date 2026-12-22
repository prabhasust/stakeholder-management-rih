// The one way domain code writes a log line (FR-004, FR-007, BE-20, T-05).
// It takes identifiers, categories, counts and flags only. A free-text value, a token, a recipient or a field it
// does not know by name is refused with an error, so a payload cannot reach a log by accident.

export type LogValue = string | number | boolean;

export interface SafeLogger {
  info(event: string, fields?: Record<string, LogValue>): void;
}

// The names a log line may carry. Adding one is a decision, not a convenience.
const ALLOWED_FIELDS: ReadonlySet<string> = new Set([
  "runId", "jobId", "itemRef", "alertId", "requestIdentifier", "connectorId",
  "startedBy", "outcome", "failureCategory", "state", "circuit", "late",
  "itemsHandled", "itemsDone", "itemsHeldAside", "itemsRejected", "itemsWaiting", "retries", "refusedRecipientCount",
  // F-045 T090 (DEC-F045-21, CF-11): a refusal says who acted, when, on what target, doing what, and why. Each is an identifier or a time, never text.
  "serviceIdentity", "at", "target", "operation", "reason",
]);

const EVENT_NAME = /^[a-z0-9.-]{1,64}$/;
// An identifier or a category: letters, digits and a few separators. No space, no @, so no sentence and no address.
const IDENTIFIER = /^[A-Za-z0-9:_.-]{1,128}$/;
const LOOKS_LIKE_A_CREDENTIAL = /^(MOCK-TOKEN-|Bearer|eyJ)/i;

function refuse(reason: string): never {
  throw new Error(`Log refused: ${reason}`);
}

function checkValue(name: string, value: unknown): LogValue {
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && IDENTIFIER.test(value) && !LOOKS_LIKE_A_CREDENTIAL.test(value)) return value;
  return refuse(`the value of ${name} is not an identifier, a category, a number or a flag`);
}

/** A logger that writes one JSON line per call to `write`. */
export function createSafeLogger(write: (line: string) => void): SafeLogger {
  return {
    info(event, fields = {}) {
      if (!EVENT_NAME.test(event)) refuse("the event name is not allowed");
      const line: Record<string, LogValue> = { event };
      for (const [name, value] of Object.entries(fields)) {
        if (!ALLOWED_FIELDS.has(name)) refuse(`${name} is not a field a log line may carry`);
        line[name] = checkValue(name, value);
      }
      write(JSON.stringify(line));
    },
  };
}

/** A logger that writes nothing. The default when no logger is given. */
export const silentLogger: SafeLogger = { info: () => undefined };
