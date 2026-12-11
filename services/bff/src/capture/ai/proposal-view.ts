// F-020 T036 (FR-005, FR-009, FR-024, FR-025; contract `CaptureProposalView`; data-model sections 1.3 and 6): what the review
// screen is told about the proposal. A reply that holds values is always built here, from values that have passed the checks
// as the user, so a fresh proposal and one read back from the log are the same reply.
import type { ReadResult } from "../../register/visible-organisation";
import { inViewOrder, readStoredProposal, type ViewValue } from "./ai-suggestion-log";
import { mayCreateCommitments, notKnownNamesNow, type CheckContext } from "./proposal-checks";
import type { NamedPerson } from "./proposal-types";
import type { ProposalViewState } from "./proposal-types";

/** The contract's CaptureProposalView. */
export interface ProposalView {
  proposalState: ProposalViewState;
  /** The stored proposal's request id: null unless the state is `shown`. */
  requestId: string | null;
  values: Array<{ valueId: string; field: string; valueState: "ai_suggested"; aiSuggested: true; value: Record<string, unknown> }>;
  notKnownNames: string[];
  mayCreateCommitments: boolean;
}

/** A state with no values: everything but `shown`. */
export function viewWithoutValues(state: Exclude<ProposalViewState, "shown">, context: Pick<CheckContext, "user">): ProposalView {
  return { proposalState: state, requestId: null, values: [], notKnownNames: [], mayCreateCommitments: mayCreateCommitments(context.user) };
}

/** The reply for a proposal that holds these values. Every value is "AI suggested" until a person decides (FR-009). */
export function shownView(requestId: string, values: readonly ViewValue[], notKnownNames: readonly string[], context: Pick<CheckContext, "user">): ProposalView {
  return {
    proposalState: "shown", requestId, notKnownNames: [...notKnownNames], mayCreateCommitments: mayCreateCommitments(context.user),
    values: inViewOrder(values).map(({ id, field, shown }) => ({ valueId: id, field, valueState: "ai_suggested", aiSuggested: true, value: shown })),
  };
}

/**
 * The view of a stored proposal: its rows read as the user, each checked again now (PC-01 to PC-09). A field that is Off
 * now, or a record the user may no longer open, leaves its value out. The assistant is not asked and nothing is written.
 */
export async function storedView(
  context: CheckContext, itemId: string, stored: { requestId: string; notKnownNames: readonly string[]; namedPeople?: readonly NamedPerson[] },
): Promise<ReadResult<ProposalView>> {
  const read = await readStoredProposal(context, itemId, stored.requestId);
  if (!read.ok) return read;
  const names = await notKnownNamesNow(context, stored);
  if (!names.ok) return names;
  return { ok: true, value: shownView(stored.requestId, read.value.values, names.value, context) };
}
