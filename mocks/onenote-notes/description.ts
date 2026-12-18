// The notes mock's machine-readable description (SIM-MCK-02, notes-mock.md). TS-34 checks it against the spec.
import type { OutlookMockDescription } from "../outlook-mail/description";
import { SELF_THROTTLE } from "./self-throttle";

export interface NotesMockDescription extends OutlookMockDescription {
  /** The version of the interface file the mock copies. */
  interfaceVersion: string;
}

export function describeNotesMock(): NotesMockDescription {
  return {
    mockVersion: "1.0.0",
    interfaceVersion: "1.0.0",
    copies: "Microsoft Graph v1.0 OneNote read slice (onenote-graph.openapi.yaml 1.0.0) [Confirm]",
    rules: [
      { id: "ON-01", summary: "A notebook, section or page is returned only to a seeded user in its permitted viewers; anyone else gets the same 404 as a missing id." },
      { id: "ON-02", summary: "listNotebooks gives each caller the notebooks they can reach, with their role (Owner, Contributor or Reader); keeping only owned ones is the connector's job." },
      { id: "ON-03", summary: "Only a run-bound token this mock issued, of kind delegated; 401 otherwise, 403 for another kind." },
      { id: "ON-04", summary: "Every route is under /me; any other path is 404 and no route writes." },
      { id: "ON-05", summary: "More than 30 requests by one user in 1,000 ms get 429 with Retry-After 1 (Proposal)." },
      { id: "ON-06", summary: "Page content is returned unchanged and never acted on (injection traps)." },
    ],
    selfThrottle: { ...SELF_THROTTLE },
    leftOut: [
      "Create, change, copy, move and delete of notebooks, sections and pages",
      "Page images and attachments as files (only their tags in the HTML)",
      "OneNote change notifications",
      "Search",
      "Site and group notebooks",
      "The scope claim check on the token",
      "Real throttling limits",
    ],
  };
}
