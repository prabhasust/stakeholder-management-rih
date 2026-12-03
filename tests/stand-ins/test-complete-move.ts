// Test-only stand-in for F-007's `completeMove(documentId)` (T074; data-model section 13 rule 4, T-SCH-06). F-006 builds
// no move of a file and no caller of completeMove; F-007 owns both. This stand-in only marks the held moves of one
// Document `completed` in the records mock's run, so a test can see what a reader gets once the move is done.
import type { RunningRecordsMock } from "../support/records-mock-client";

/** Completes every held move of one Document in the run; returns how many it completed. */
export function completeMoveStandIn(records: RunningRecordsMock, documentId: string): number {
  return records.mock.completeHeldMoves(records.run.runId, documentId);
}
