// The workbooks mock's machine-readable description (SIM-MCK-02, workbooks-mock.md). TS-34 checks it against the spec.
import type { NotesMockDescription } from "../onenote-notes/description";
import { SELF_THROTTLE } from "./self-throttle";

export function describeWorkbooksMock(): NotesMockDescription {
  return {
    mockVersion: "1.0.0",
    interfaceVersion: "1.0.0",
    copies: "Microsoft Graph v1.0 drive item and workbook slice (excel-graph.openapi.yaml 1.0.0) [Confirm]",
    rules: [
      { id: "XW-01", summary: "/me/drive is the caller's own drive; no other drive or user path exists (404)." },
      { id: "XW-02", summary: "A path or item not in the caller's drive gets 404 itemNotFound, the same body as a missing one." },
      { id: "XW-03", summary: "Only a run-bound token this mock issued, of kind delegated; 401 otherwise, 403 for another kind." },
      { id: "XW-04", summary: "createWorkbookFile with conflict behaviour fail on an existing path gets 409 nameAlreadyExists; only the blank workbook bytes are accepted." },
      { id: "XW-05", summary: "The header row of every write is recorded in the request log (column names only, never values)." },
      { id: "XW-06", summary: "More than 30 requests by one user in 1,000 ms get 429 with Retry-After 1 (Proposal)." },
      { id: "XW-07", summary: "writeRange, clearRange, addTable and renameTable need a session opened on that file; closeSession ends it; changes are visible to the next read." },
    ],
    selfThrottle: { ...SELF_THROTTLE },
    leftOut: [
      "Formulas, formatting, charts and comments as Excel objects (cell values only)",
      "File delete, rename, move, share and versions",
      "Drive change notifications",
      "Other drives and sites",
      "The scope claim check on the token",
      "Real throttling limits",
      "Real workbook-session expiry",
    ],
  };
}
