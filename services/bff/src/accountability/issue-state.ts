// F-026 T013 (FR-002; data-model.md section 3, Q1): when an issue is open. F-022 owns issue statuses and has not been
// built, so until it is, the view reads the stored status word and treats only the exact word "closed" as closed.
// This rule is kept alone in this file so F-022 replaces it here, and nothing else in the view changes (OI-F026-06).

/** An issue is open unless its stored status is exactly `closed` (case matters: the stored word is shown as it is). */
export function issueIsOpen(status: string): boolean {
  return status !== "closed";
}
