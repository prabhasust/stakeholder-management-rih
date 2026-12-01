// Fixed mock fault modes for FR-009 and SC-002.

export type FaultMode = "none" | "down" | "slow" | "throttled" | "bad_data" | "duplicate";

/** Returns whether a string is one of the fixed mock fault modes. */
export function isFaultMode(value: string): value is FaultMode {
  return value === "none" || value === "down" || value === "slow"
    || value === "throttled" || value === "bad_data" || value === "duplicate";
}

export interface FaultBehavior {
  mode: FaultMode;
  status: "ready" | "unavailable" | "throttled" | "bad_data";
  delayMilliseconds: number;
  duplicate: boolean;
}

/** Maps a fixed mock fault to an observable baseline behavior. */
export function getFaultBehavior(mode: FaultMode): FaultBehavior {
  if (mode === "down") {
    return { mode, status: "unavailable", delayMilliseconds: 0, duplicate: false };
  }
  if (mode === "slow") {
    return { mode, status: "ready", delayMilliseconds: 10000, duplicate: false };
  }
  if (mode === "throttled") {
    return { mode, status: "throttled", delayMilliseconds: 0, duplicate: false };
  }
  if (mode === "bad_data") {
    return { mode, status: "bad_data", delayMilliseconds: 0, duplicate: false };
  }
  if (mode === "duplicate") {
    return { mode, status: "ready", delayMilliseconds: 0, duplicate: true };
  }
  return { mode: "none", status: "ready", delayMilliseconds: 0, duplicate: false };
}

export interface MockFaultResponse {
  status: number;
  body: unknown;
  category?: "unavailable" | "throttled" | "bad_request";
  retryAfterSeconds?: number;
  delayMilliseconds: number;
}

/** Applies a fixed fault to the HTTP-style response a mock caller observes. */
export function applyMockFaultToResponse(
  mode: FaultMode,
  normalStatus: number,
  normalBody: unknown,
): MockFaultResponse {
  if (mode === "down") {
    return { status: 503, body: { category: "unavailable", retryable: true }, category: "unavailable", delayMilliseconds: 0 };
  }
  if (mode === "slow") {
    return { status: normalStatus, body: normalBody, delayMilliseconds: 10000 };
  }
  if (mode === "throttled") {
    return {
      status: 429,
      body: { category: "throttled", retryable: true, retryAfterSeconds: 30 },
      category: "throttled",
      retryAfterSeconds: 30,
      delayMilliseconds: 0,
    };
  }
  if (mode === "bad_data") {
    return { status: 502, body: "malformed", category: "bad_request", delayMilliseconds: 0 };
  }
  if (mode === "duplicate") {
    return { status: normalStatus, body: [normalBody, normalBody], delayMilliseconds: 0 };
  }
  return { status: normalStatus, body: normalBody, delayMilliseconds: 0 };
}
