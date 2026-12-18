// F-020 T085 (FR-002, FR-026, NFR-SEC-A11; data-model sections 2.1, 2.2 and 5.3): the item's `aiProposal` column. It says
// where a proposal request is: asked for (`requested`), stored (`stored`) or being confirmed. It never holds a value; those
// are the log rows. The three changes made here are each one update of the item as the user, with If-Match, recorded as a
// capture change (an audit entry before the write, a `record.change` event after it).
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../../connectors/shared/result";
import { withCaptureChangeRecorded, type CaptureRecording } from "../capture-logging";
import type { CaptureAccess } from "../capture-access";
import type { AiProposalState, NamedPerson } from "./proposal-types";

/** CON-11's question budget is 28,000 ms; twice that and a margin is how long a request may have been running (data-model 5.3). */
const REQUEST_IS_STALE_AFTER_MILLISECONDS = 60_000;

/** The state an item holds, or nothing when the column is empty or is not a state this feature wrote. */
export function stateOf(item: StoredRecord): AiProposalState | undefined {
  if (typeof item.aiProposal !== "string" || item.aiProposal === "") return undefined;
  try {
    const found = JSON.parse(item.aiProposal) as AiProposalState;
    return found && typeof found.requestId === "string" && ["requested", "stored", "confirming"].includes(found.state) ? found : undefined;
  } catch {
    return undefined;
  }
}

/** Whether a `requested` state may still have a request running, in this process or another. */
export const isRequestRunning = (state: Extract<AiProposalState, { state: "requested" }>, now: Date): boolean =>
  now.getTime() - Date.parse(state.requestedOn) <= REQUEST_IS_STALE_AFTER_MILLISECONDS;

type Step = "proposal_claimed" | "proposal_stored" | "proposal_released" | "followups_finished";

/** One update of the item's `aiProposal`, with the version the caller read. `null` empties the column. */
function change(recording: CaptureRecording, item: StoredRecord, version: string, step: Step, state: AiProposalState | null): Promise<ConnectorResult<{ version: string }>> {
  return withCaptureChangeRecorded(recording, {
    step, action: "edit", itemId: item.id, scope: String(item.scope), sensitivity: item.sensitivity as CaptureAccess["sensitivity"],
    call: () => recording.reader.request.store.updateRecord("capture-item", item.id, version, { aiProposal: state === null ? null : JSON.stringify(state) }),
  });
}

/** The first request for an item (or a new one for a request that was cut short): `requested`, so no second request is made. */
export const claim = (recording: CaptureRecording, item: StoredRecord, requestId: string): Promise<ConnectorResult<{ version: string }>> =>
  change(recording, item, item.version, "proposal_claimed", {
    state: "requested", requestId, requestedOn: recording.now.toISOString(), fromVersion: item.version,
  });

/**
 * Whether the version a screen sends with Confirm or Discard is the item's version. Claiming the item for a proposal request
 * writes it, so a screen that opened the item just before holds the version the claim replaced (`fromVersion`). Refusing it
 * would make Confirm and Discard fail while the assistant is still working, which FR-008 says they must not. Any other version
 * is still "changed" (F-018's rule).
 */
export function isCurrentVersion(item: StoredRecord, sent: string): boolean {
  if (item.version === sent) return true;
  const state = stateOf(item);
  return state?.state === "requested" && state.fromVersion === sent;
}

/** The rows are written: the item says so, with the names the assistant gave that the hub does not know. */
export const markStored = (
  recording: CaptureRecording, item: StoredRecord, version: string, stored: { requestId: string; rowCount: number; notKnownNames: string[]; namedPeople: NamedPerson[] },
): Promise<ConnectorResult<{ version: string }>> =>
  change(recording, item, version, "proposal_stored", { state: "stored", storedOn: recording.now.toISOString(), ...stored });

/** The second phase of confirm is done (ADR-F020-04, step 2c): the item no longer waits on anything, so its column is emptied. */
export const finish = (recording: CaptureRecording, item: StoredRecord): Promise<ConnectorResult<{ version: string }>> =>
  change(recording, item, item.version, "followups_finished", null);

/** Gives the claim back so the next opening asks again (FR-026). A release that fails is left to the 60-second recovery. */
export const release = (recording: CaptureRecording, item: StoredRecord, version: string): Promise<ConnectorResult<{ version: string }>> =>
  change(recording, item, version, "proposal_released", null);
