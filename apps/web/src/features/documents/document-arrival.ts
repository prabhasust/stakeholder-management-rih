// F-024 (UI-03): the words a document page opens with after an upload (M-01, M-02 or M-26). The upload form leaves them
// for the one page it opens; the page shows them once and drops them when it closes, so a later visit opens plainly.

let waiting: { path: string; words: string } | undefined;

/** Leaves the words for the page at `path`, which the upload is about to open. */
export function leaveArrivalWords(path: string, words: string): void {
  waiting = { path, words };
}

/** The words left for the page at `path`, if any. Reading does not drop them (React may draw a page twice). */
export function arrivalWordsFor(path: string): string | undefined {
  return waiting?.path === path ? waiting.words : undefined;
}

/** Drops the words left for the page at `path`, when that page closes. */
export function dropArrivalWords(path: string): void {
  if (waiting?.path === path) waiting = undefined;
}
