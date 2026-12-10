// Valid new records for the five capture tables, for F-018's store and access tests (data-model §2 to §6).
// Every value is invented. These tests exercise the store itself, which holds no capture row until a user makes one.
import { randomUUID } from "node:crypto";

type Fields = Record<string, unknown>;

export const CAPTURE_TABLES = [
  "capture-item", "calendar-opt-in", "calendar-read-point", "capture-rate", "waiting-attachment",
] as const;
export type CaptureTable = (typeof CAPTURE_TABLES)[number];

const SOME_TIME = "2026-12-01T00:00:00.000Z";
const inNetwork = (user: string): Fields => ({ user, scope: "network", sensitivity: "general" });

/** One new row of each capture table, belonging to `user`. A test overrides the fields it cares about. */
export const captureSample: Record<CaptureTable, (user: string) => Fields> = {
  "capture-item": (user) => ({
    ...inNetwork(user), sourceType: "email", sourceReference: `synthetic-message-${randomUUID()}`, status: "new",
  }),
  // An opt-in row is not team data: it is hub-wide and general (data-model §3).
  "calendar-opt-in": (user) => ({
    user, scope: "hub-wide", sensitivity: "general", decision: "off", decidedAt: SOME_TIME, recordedBy: "user",
    decidedUnderAccess: "network:general",
  }),
  "calendar-read-point": (user) => ({ ...inNetwork(user), optIn: randomUUID(), failedRuns: 0 }),
  "capture-rate": (user) => ({ ...inNetwork(user), captureItem: randomUUID(), countedOn: "2026-12-01", confirmed: false }),
  "waiting-attachment": (user) => ({
    ...inNetwork(user), interaction: randomUUID(), messageRef: "synthetic-message-1", attachmentRef: "synthetic-attachment-1",
    attachmentName: "Synthetic agenda.pdf", attachmentState: "waiting", attempts: 0, countedFailures: 0,
    nextAttemptAt: SOME_TIME, delayAlerted: false, labelAlerted: false,
  }),
};

/** One allowed change of each capture table, used where a test needs "any change". */
export const captureChange: Record<CaptureTable, Fields> = {
  "capture-item": { sourceType: "email-saved" },
  "calendar-opt-in": { decision: "on" },
  "calendar-read-point": { failedRuns: 1 },
  "capture-rate": { confirmed: true },
  "waiting-attachment": { attempts: 1 },
};
