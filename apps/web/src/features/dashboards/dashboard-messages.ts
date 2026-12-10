// F-027 T041: the words of the Dashboards screen (contracts/dashboards-ui.md sections 2 to 5; FR-005, FR-008, FR-026,
// NFR-UX-10). One place, so a screen never writes its own version of a message.
import type { ViewId } from "./reports-client";

export const VIEW_NAMES: Record<ViewId, string> = { executive: "Executive", board: "Board", engager: "Engager" };

export const VIEW_PURPOSES: Record<ViewId, string> = {
  executive: "The state of our government relationships",
  board: "What the board needs to see",
  engager: "Your work with government stakeholders",
};

export const DASHBOARD_WORDS = {
  notAllowed: "You do not have access to this.",
  nothingToShow: "Nothing to show here yet.",
  noMatch: "No records match these filters.",
  refreshUnknown: "Refresh time not available",
  refreshFailed: "Figures may be out of date: the last refresh failed.",
  timeout: "Dashboards took too long to load. Try again.",
  unavailable: "Dashboards are not available right now. The rest of the hub still works.",
  badData: "Dashboards could not be shown because the report data was not as expected. Tell the hub administrator.",
  badDataFromMe: "Too many of your records to filter by Me. Clear the owner filter.",
  fileTooLarge: "The file would be too large. Narrow the filters and try again.",
  exporting: "Exporting…",
  producing: "Producing board pack…",
} as const;

/** The busy message, with the wait the hub asked for when it gave one. */
export function throttledWords(retryAfterSeconds?: number): string {
  const wait = retryAfterSeconds === undefined ? "in a minute" : `in ${retryAfterSeconds} seconds`;
  return `Dashboards are busy right now. Try again ${wait}.`;
}
