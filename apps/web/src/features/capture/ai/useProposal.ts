// Asks for the AI proposal of the item being reviewed (F-020 T039; FR-002, FR-008; UI contract section 3, DEC-F020-03).
// The review never waits for it: this hook runs beside the review and only adds to it. It asks once; while the hub says
// "preparing" it asks again after 5 seconds, at most 6 more times, and then settles on "not available".
import { useEffect, useState } from "react";
import type { CaptureClient, CaptureProposalView } from "../capture-client";

export const ASK_AGAIN_AFTER_MS = 5_000;
export const MOST_REPEATS = 6;

/**
 * What the screen knows: still asking (shown as "Preparing AI suggestions…", the same line the hub's "preparing" gets),
 * or the hub's view. A failed call and a spent wait both read as "not available".
 */
export type ProposalLoad = { status: "asking" } | { status: "settled"; view: CaptureProposalView };

const NOT_AVAILABLE: CaptureProposalView = { proposalState: "not_available", values: [], notKnownNames: [], mayCreateCommitments: false };

interface AskPlan {
  ask: () => Promise<CaptureProposalView>;
  /** Waits the given time. A parameter so a test needs no real clock. */
  wait: (milliseconds: number) => Promise<void>;
  /** False once the screen has moved on; nothing more is asked or told then. */
  isCurrent: () => boolean;
}

/** Asks until the hub gives a state other than "preparing", or the repeats are used up. Never throws. */
export async function askUntilSettled({ ask, wait, isCurrent }: AskPlan): Promise<CaptureProposalView | undefined> {
  for (let repeat = 0; repeat <= MOST_REPEATS; repeat += 1) {
    if (repeat > 0) {
      await wait(ASK_AGAIN_AFTER_MS);
      if (!isCurrent()) return undefined;
    }
    let view: CaptureProposalView;
    try {
      view = await ask();
    } catch {
      // The assistant being down is a view, not an error (the hub says not_available); anything else reads the same here.
      return isCurrent() ? NOT_AVAILABLE : undefined;
    }
    if (!isCurrent()) return undefined;
    if (view.proposalState !== "preparing") return view;
  }
  return NOT_AVAILABLE;
}

const waitFor = (milliseconds: number) => new Promise<void>((resolve) => { setTimeout(resolve, milliseconds); });

/** `enabled` is false while the review itself is loading or for an item that is already closed: nothing is asked then. */
export function useProposal(client: CaptureClient, itemId: string, enabled: boolean): ProposalLoad {
  const [load, setLoad] = useState<ProposalLoad>({ status: "asking" });

  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    setLoad({ status: "asking" });
    void askUntilSettled({
      ask: () => client.requestProposal(itemId),
      wait: waitFor,
      isCurrent: () => current,
    }).then((view) => {
      if (current && view !== undefined) setLoad({ status: "settled", view });
    });
    return () => { current = false; };
  }, [client, itemId, enabled]);

  return load;
}
