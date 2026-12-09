// F-016 CR-F016-09 (FR-019, FR-021; PR gate decision 4, 8 Dec 2026): the bound function `srih_HasHiddenLinks`. It says
// whether the interaction has a link in use that the caller may not read, and nothing else: no name and no count. The
// hub then refuses a confirm or a date change it could not carry out in full. It runs as the signed-in user; no service
// identity is involved. A copy of what the real store must do (OI-F016-21): early warning only (NFR-INT-11).
import { canSeeStoredRow, findVisibleRow, type OperationContext } from "./operation-context";
import { notFoundReply, type Reply } from "./reply";
import { ARCHIVED_STATE } from "./store";

// F-021 CR-F021-13: the same question for a commitment, so the page can tell "None recorded" from "Hidden".
export function hasHiddenLinks(context: OperationContext, entitySet: string, artefactId: string): Reply {
  // A record the caller may not open is the same 404 as a missing one (RS-09).
  if (!findVisibleRow(context, entitySet, artefactId)) return notFoundReply();
  const hidden = context.store.rowsOf("srih_links").some((link) =>
    String(link.columns._srih_artefact_value ?? "").toLowerCase() === artefactId
    && link.columns.statecode !== ARCHIVED_STATE
    && !canSeeStoredRow(context, link));
  return { status: 200, body: { HasHiddenLinks: hidden } };
}
