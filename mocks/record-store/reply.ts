// What an operation of the records mock hands back to the HTTP layer, and the error body of the
// copied Dataverse format `{ error: { code, message } }` (FR-030, SIM-M365-01, SIM-M365-02).

export interface Reply {
  status: number;
  /** Absent for 204. */
  body?: unknown;
  headers?: Record<string, string>;
}

// Mock values. The real service's codes are a [Confirm] item (DEC-F005-15); the connector reads the
// status, never these codes.
export const ERROR_CODES = {
  unauthorised: "0x80072560",
  badRequest: "0x80060888",
  forbidden: "0x80040220",
  notFound: "0x80040217",
  preconditionFailed: "0x80060882",
  conflict: "0x80060884",
  throttled: "0x80072321",
  unavailable: "0x80072322",
} as const;

/** Builds an error reply in the format the real service uses. */
export function errorReply(status: number, code: string, message: string, headers?: Record<string, string>): Reply {
  return { status, body: { error: { code, message } }, headers };
}

export function badRequestReply(message: string): Reply {
  return errorReply(400, ERROR_CODES.badRequest, message);
}

/** The caller lacks the privilege for this change on this table (RS-14); the message never names a value. */
export function forbiddenReply(message: string): Reply {
  return errorReply(403, ERROR_CODES.forbidden, message);
}

/** The row already holds what the change would set once (F-020 RS-28b: an outcome is recorded once). */
export function conflictReply(message: string): Reply {
  return errorReply(409, ERROR_CODES.conflict, message);
}

export function preconditionFailedReply(message: string): Reply {
  return errorReply(412, ERROR_CODES.preconditionFailed, message);
}

/**
 * The one answer for a record that does not exist and for one the caller may not see (RS-09, L-04):
 * the message never names the id, so the two cannot be told apart.
 */
export function notFoundReply(): Reply {
  return errorReply(404, ERROR_CODES.notFound, "The record does not exist.");
}
