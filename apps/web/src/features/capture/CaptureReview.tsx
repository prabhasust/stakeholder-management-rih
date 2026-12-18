// The review of one capture item (F-018 FR-014 to FR-017; UI contract section 2; design-system.md 12.3): the headline
// with "Not saved", the steps, then either the editor, "Saved as an interaction." or, for something already recorded,
// who recorded it. F-020 (T039) adds the AI proposal: the header says "AI suggestion · Not saved" while one is shown.
import { useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { Skeleton } from "../../shared/components/Skeleton";
import { StatusPill } from "../../shared/components/StatusPill";
import { formatDate, formatTime } from "../../shared/format/date-time";
import { Callout } from "../../shared/theme-components/Callout";
import { Card } from "../../shared/theme-components/Card";
import { Stepper } from "../../shared/theme-components/Stepper";
import { AI_WORDS } from "./ai/ai-capture-messages";
import { isShown } from "./ai/proposal-values";
import { useProposal } from "./ai/useProposal";
import type { CaptureClient, CaptureReviewView } from "./capture-client";
import { MARK_WORDS, REVIEW_WORDS } from "./capture-messages";
import { SOURCE_KINDS } from "./CaptureItemList";
import { ReviewEditor } from "./ReviewEditor";
import { useReview } from "./useReview";

interface CaptureReviewProps {
  client: CaptureClient;
  itemId: string;
  matchingSwitchedOn: boolean;
  onDiscarded: () => void;
}

/** The place of each step in the stepper. */
const REVIEWING = 1;
const ALL_DONE = 3;

function subtitleOf(review: CaptureReviewView): string {
  const day = formatDate(review.occurredAt);
  if (review.sourceType === "note") return REVIEW_WORDS.noteSubtitle(day);
  if (review.sourceType === "email") return REVIEW_WORDS.emailSubtitle(review.people.find((person) => person.part === "sender")?.displayName, day);
  const end = review.endsAt ? `–${formatTime(review.endsAt)}` : "";
  return REVIEW_WORDS.meetingSubtitle(`${day} ${formatTime(review.occurredAt)}${end}`);
}

/** Said in place of the form once there is an interaction, with the way to it. */
function Recorded({ words, interactionId }: { words: string; interactionId: string }) {
  return (
    <Card>
      <p role="status">{words}</p>
      <InAppLink path={`/interactions/${interactionId}`}>{REVIEW_WORDS.openInteraction}</InAppLink>
    </Card>
  );
}

export function CaptureReview({ client, itemId, matchingSwitchedOn, onDiscarded }: CaptureReviewProps) {
  const { load, readAgain, tryAgain } = useReview(client, itemId);
  const [savedId, setSavedId] = useState<string | undefined>(undefined);
  // F-020: ask for the AI proposal once the item is open and still waiting. The review never waits for the answer (FR-008).
  const opened = load.status === "ready" ? load.review : undefined;
  const proposal = useProposal(client, itemId, opened !== undefined && opened.status !== "confirmed" && opened.alreadyRecorded === undefined);
  // The hub claims and stores the proposal on the item, which gives it a new version. Read it again once the proposal has
  // settled, or "Confirm and save" would send the old version and be told the item changed (412).
  const proposalSettled = proposal.status === "settled";
  useEffect(() => {
    if (proposalSettled) void readAgain();
  }, [proposalSettled, readAgain]);

  if (load.status === "loading") return <div aria-label={REVIEW_WORDS.loading}><Skeleton shape="list" rows={4} /></div>;
  if (load.status === "failed") return <ErrorState message={REVIEW_WORDS.loadFailed} onTryAgain={tryAgain} />;
  // A confirmed item is read as closed by a later look, but the user who just confirmed it is told it was saved.
  if (load.status === "closed" && savedId === undefined) return <p role="status">{REVIEW_WORDS.closed}</p>;
  if (load.status === "closed") return <Recorded words={REVIEW_WORDS.confirmed} interactionId={savedId!} />;

  const { review, source } = load;
  const recorded = review.alreadyRecorded;
  const owner = recorded?.owner?.displayName ?? REVIEW_WORDS.unnamedOwner;
  const closed = recorded?.kind === "closed";
  const suggested = proposal.status === "settled" && isShown(proposal.view);
  return (
    <div className="capture-review" data-testid="capture-review">
      {/* One card heads the review, as Home's blocks do (owner, 15 Dec 2026): the kind of source, who and when, the
          title and where it stands, then the steps. */}
      <div className="theme-card capture-review-card">
        <div className="capture-band capture-review-head">
          <span className="capture-band-tile" aria-hidden="true"><Icon name={SOURCE_KINDS[review.sourceType].icon} /></span>
          <div className="capture-band-heading">
            <p className="capture-band-area">{subtitleOf(review)}</p>
            <h2 className="capture-review-title">{review.title}</h2>
          </div>
          <div className="capture-marks">
            {review.marks.filter((mark) => MARK_WORDS[mark] !== undefined).map((mark) => <span key={mark} className="kind-chip">{MARK_WORDS[mark]}</span>)}
            {savedId === undefined && !closed && <StatusPill tone="cooling" word={suggested ? AI_WORDS.headerPill : REVIEW_WORDS.notSaved} />}
          </div>
        </div>
        <div className="capture-review-steps">
          <Stepper steps={REVIEW_WORDS.steps} current={savedId === undefined && !closed ? REVIEWING : ALL_DONE} />
        </div>
      </div>
      {savedId !== undefined && <Recorded words={REVIEW_WORDS.confirmed} interactionId={savedId} />}
      {savedId === undefined && closed && <Recorded words={REVIEW_WORDS.recordedClosed(owner)} interactionId={recorded.interactionId} />}
      {savedId === undefined && !closed && (
        <>
          {recorded?.kind === "needs_owner" && <Callout tone="amber"><span role="status">{REVIEW_WORDS.recordedNeedsOwner(owner)}</span></Callout>}
          <ReviewEditor
            client={client} review={review} source={source} matchingSwitchedOn={matchingSwitchedOn} proposal={proposal}
            readAgain={readAgain} onSaved={setSavedId} onDiscarded={onDiscarded}
          />
        </>
      )}
    </div>
  );
}
