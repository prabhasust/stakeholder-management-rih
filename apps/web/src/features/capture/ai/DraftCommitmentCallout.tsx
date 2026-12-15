// A draft commitment the AI found, and what a person does with it (F-020 T054; FR-019, FR-020, FR-032, NFR-UX-04; UI contract AIC-02
// and AIC-05; design-system 12.3 attention callout). Every part the AI proposed carries "AI suggested". A draft is not a commitment
// until a person has given it a due date and an owner, so "Accept" appears only once both are set (AC-03); "Reject" is always there.
// The owner is chosen with F-014's owner picker and is a hub user, as F-021's is. Completing a draft makes it different from what the
// AI proposed, so the decision it records is "edited" (AC-04). Nothing is saved here: the hub makes the commitment at confirm.
import { useState, type ReactNode } from "react";
import { AiLabel } from "../../../shared/components/AiLabel";
import { Callout } from "../../../shared/theme-components/Callout";
import { CommitmentOwnerField } from "../../commitments/CommitmentOwnerField";
import type { ProposedValue } from "../capture-client";
import { AI_WORDS } from "./ai-capture-messages";
import type { components } from "./ai-capture-types";
import type { Decision } from "./decision-types";

type Draft = components["schemas"]["DraftCommitment"];
const WORDS = AI_WORDS.draft;

interface DraftCommitmentCalloutProps {
  shown: ProposedValue;
  /** The draft as one line, for the row's heading and for the words that name a draft still waiting. */
  words: string;
  decision: Decision | undefined;
  onDecide: (decision: Decision) => void;
}

/** One part of the draft: its name, its value, and "AI suggested" while the person has not decided. */
function Part({ name, isDecided, children }: { name: string; isDecided: boolean; children: ReactNode }) {
  return (
    <div className="capture-ai-draft-part">
      <dt>{name}</dt>
      <dd><AiLabel isConfirmed={isDecided} words={AI_WORDS.suggested} tagTestId="ai-part-label">{children}</AiLabel></dd>
    </div>
  );
}

/** A part the AI did not propose: it says what the person has to add, and has no "AI suggested" beside it. */
function MissingPart({ name, needs }: { name: string; needs: string }) {
  return (
    <div className="capture-ai-draft-part">
      <dt>{name}</dt>
      <dd>{needs}</dd>
    </div>
  );
}

export function DraftCommitmentCallout({ shown, words, decision, onDecide }: DraftCommitmentCalloutProps) {
  const draft = shown.value as Draft;
  const [dueDate, setDueDate] = useState(decision?.commitment?.dueDate ?? draft.dueDate ?? "");
  const [owner, setOwner] = useState<{ hubUser: string; name: string } | undefined>(
    decision?.commitment === undefined ? undefined : { hubUser: decision.commitment.owner, name: decision.commitment.ownerName },
  );
  const isDecided = decision !== undefined;
  const isComplete = dueDate !== "" && owner !== undefined;
  // A change after accepting: what the hub will be sent is the earlier commitment, so the person is told to accept again.
  const changedSinceAccepted = decision?.commitment !== undefined && (decision.commitment.dueDate !== dueDate || decision.commitment.owner !== owner?.hubUser);

  function accept() {
    if (owner === undefined || dueDate === "") return;
    onDecide({
      state: "edited",
      commitment: { title: draft.title, madeBy: draft.madeBy, owner: owner.hubUser, ownerName: owner.name, dueDate, status: "open" },
    });
  }

  return (
    <>
      {isDecided
        ? <><span data-testid="ai-words">{words}</span>{" "}<span className={`chip capture-ai-mark capture-ai-mark-${decision.state}`} data-testid="ai-mark">{AI_WORDS.decided[decision.state]}</span></>
        : <AiLabel isConfirmed={false} words={AI_WORDS.suggested} tagTestId="ai-label"><span data-testid="ai-words">{words}</span></AiLabel>}
      <Callout tone="amber">
        <dl className="capture-ai-draft">
          <Part name={WORDS.title} isDecided={isDecided}>{draft.title}</Part>
          <Part name={WORDS.madeBy} isDecided={isDecided}>{WORDS.madeByWho[draft.madeBy]}</Part>
          {draft.dueDate === null
            ? <MissingPart name={WORDS.dueDate} needs={dueDate === "" ? `${WORDS.needsDate}${draft.dateAsWritten === null ? "" : `. ${WORDS.asWritten(draft.dateAsWritten)}`}` : dueDate} />
            : <Part name={WORDS.dueDate} isDecided={isDecided}>{draft.dueDate}</Part>}
          {draft.owner === null
            ? <MissingPart name={WORDS.owner} needs={owner === undefined ? WORDS.needsOwner : owner.name} />
            : <Part name={WORDS.owner} isDecided={isDecided}>{draft.owner.name}</Part>}
          <Part name={WORDS.status} isDecided={isDecided}>{WORDS.statusOpen}</Part>
        </dl>
        {/* What the person adds, side by side on a wide card: the due date and the owner. */}
        <div className="capture-ai-draft-controls">
          <div className="form-field">
            <label className="form-label" htmlFor={`draft-due-${shown.valueId}`}>{WORDS.dueDate}</label>
            <input id={`draft-due-${shown.valueId}`} type="date" className="form-control" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </div>
          <CommitmentOwnerField name={owner?.name ?? ""} onChoose={(hubUser, name) => setOwner({ hubUser, name })} />
        </div>
        <div className="capture-ai-draft-foot">
          <div>
            {!isComplete && <p className="capture-note">{WORDS.addToAccept}</p>}
            {changedSinceAccepted && <p className="capture-note" role="status">{WORDS.acceptAgain}</p>}
          </div>
          <div className="capture-ai-decide">
            {isComplete && <button type="button" className="capture-ai-action capture-ai-action-strong" aria-label={`${AI_WORDS.accept} draft commitment: ${draft.title}`} onClick={accept}>{AI_WORDS.accept}</button>}
            <button type="button" className="capture-ai-action" aria-label={`${AI_WORDS.reject} draft commitment: ${draft.title}`} onClick={() => onDecide({ state: "rejected" })}>{AI_WORDS.reject}</button>
          </div>
        </div>
      </Callout>
    </>
  );
}
