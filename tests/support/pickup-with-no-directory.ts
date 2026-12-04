// The F-009 start options for a test that only checks how the backend starts (F-001, F-004). The directory is down,
// so the pick-up never succeeds and every /api request is refused 503 (fail closed); /health/live still answers.
import type { StartBackendOptions } from "../../services/bff/src/start-backend";
import { createInMemorySecurityEventOutbox } from "./in-memory-elevation-store";

const DOWN = {
  status: "failure", operation: "no-directory", error: { category: "unavailable", retryable: false },
  durationMilliseconds: 0, retryCount: 0,
} as const;

export function pickupWithNoDirectory(): Pick<StartBackendOptions, "pickupDirectory" | "securityEvents" | "pickupLog"> {
  return {
    pickupDirectory: {
      listGroupMemberAccounts: async () => DOWN,
      getUserAccount: async () => DOWN,
    },
    securityEvents: createInMemorySecurityEventOutbox(),
    pickupLog: () => undefined,
  };
}
