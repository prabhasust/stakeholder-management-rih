// Reads one item for review, then its original (F-018 FR-014, FR-031). The review is shown as soon as it is read: an
// original that is slow or cannot be opened never holds it back.
import { useCallback, useEffect, useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";
import type { CaptureClient, CaptureReviewView, CaptureSourceView } from "./capture-client";
import { announceInboxChanged } from "./capture-events";

export type ReviewLoad =
  | { status: "loading" }
  /** The item is no longer the user's to review (confirmed, discarded or gone). */
  | { status: "closed" }
  | { status: "failed" }
  /** `source` is undefined while the original is still being opened. */
  | { status: "ready"; review: CaptureReviewView; source?: CaptureSourceView };

/** Opening can close the item as "Already recorded" (FR-020); the list and the count are then read again. */
async function openForReview(client: CaptureClient, itemId: string): Promise<CaptureReviewView> {
  const review = await client.openItem(itemId);
  if (review.status === "confirmed") announceInboxChanged();
  return review;
}

export function useReview(client: CaptureClient, itemId: string) {
  const [load, setLoad] = useState<ReviewLoad>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  /** Reads the item again for its newest version and marks. What the user typed is held elsewhere and stays. */
  const readAgain = useCallback(async () => {
    try {
      const review = await openForReview(client, itemId);
      setLoad((held) => (held.status === "ready" ? { ...held, review } : held));
    } catch (error) {
      if (error instanceof RecordsProblem && error.kind === "not_found") setLoad({ status: "closed" });
      // Otherwise the version in hand stays; the next confirm says again that the item changed.
    }
  }, [client, itemId]);

  useEffect(() => {
    let current = true;
    async function read() {
      setLoad({ status: "loading" });
      let review: CaptureReviewView;
      try {
        review = await openForReview(client, itemId);
      } catch (error) {
        const gone = error instanceof RecordsProblem && error.kind === "not_found";
        if (current) setLoad({ status: gone ? "closed" : "failed" });
        return;
      }
      if (!current) return;
      setLoad({ status: "ready", review });
      // A closed item shows no original.
      if (review.status === "confirmed") return;
      const source = await client.getSource(itemId).catch((): CaptureSourceView => ({ outcome: "unavailable" }));
      if (!current) return;
      setLoad({ status: "ready", review, source });
      // Opening a meeting's original can mark it cancelled, which changes the item's version.
      if (review.sourceType === "calendar-event" && source.outcome === "opened") await readAgain();
    }
    void read();
    return () => { current = false; };
  }, [client, itemId, attempt, readAgain]);

  return { load, readAgain, tryAgain: () => setAttempt((count) => count + 1) };
}
