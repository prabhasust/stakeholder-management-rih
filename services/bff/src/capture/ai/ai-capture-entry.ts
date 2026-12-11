// F-020 T035 (FR-018, FR-019, NFR-AI-13; data-model sections 1.4 and 9): the one AI query entry of a proposal request. It is
// F-019's entry (an access-log entry and an `ai.query` event, written with the backend's own identity) made about a capture
// item instead of a question. It holds ids, the outcome and the number of rows, never a subject, a summary or a name.
import type { SecurityEventOutbox } from "../../../../../packages/security-domain/src/ports";
import { storeTableOf } from "../../access/record-facts";
import type { BackendAccessServices } from "../../api/me-access-route";
import { writeAiQueryEntry } from "../../assistant/ai-query-entry";
import type { AiOutcome, Level } from "../../assistant/answer-view";

export interface CaptureEntry {
  /** The signed-in user's directory id. */
  user: string;
  /** The proposal's request id when the assistant was asked, else the call's. */
  requestId: string;
  outcome: AiOutcome;
  itemId: string;
  /** The item's own scope and level go on the event, as for every record event. */
  scope: string;
  sensitivity: Level;
  /** How many rows the request stored. */
  rows: number;
}

/** True when both the entry and the event were written; false means the caller answers `log_unavailable`. */
export function writeCaptureEntry(
  dependencies: { access: BackendAccessServices; securityEvents: SecurityEventOutbox | undefined; now: Date },
  entry: CaptureEntry,
): Promise<boolean> {
  const { access, securityEvents, now } = dependencies;
  // Without an outbox the event cannot be written, and an entry without its event is not the entry (F-019).
  if (securityEvents === undefined) return Promise.resolve(false);
  return writeAiQueryEntry({ accessLog: access.accessLog, securityEvents, now: () => now }, {
    user: entry.user, requestId: entry.requestId, aiOutcome: entry.outcome, sources: [],
    subject: {
      door: "capture", table: storeTableOf("capture-item"), id: entry.itemId, rows: entry.rows, scope: entry.scope, sensitivity: entry.sensitivity,
    },
  });
}
