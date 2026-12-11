// The two cards and the action bar of a review, with confirm and discard (F-018 FR-015 to FR-017, FR-030). What the
// user types is held here and nowhere else, so a failed confirm keeps it and a reload of the page forgets it.
import { useRef, useState } from "react";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { useSave } from "../../shared/records/useSave";
import { Callout } from "../../shared/theme-components/Callout";
import { useTypeChoices } from "../interactions/useTypeChoices";
import { nameOfValue, waitingValues } from "./ai/ai-confirm-part";
import { AI_WORDS } from "./ai/ai-capture-messages";
import { isShown, summaryOf } from "./ai/proposal-values";
import { valueElementId } from "./ai/ProposalPanel";
import type { ProposalLoad } from "./ai/useProposal";
import type { CaptureClient, CaptureReviewView, CaptureSourceView } from "./capture-client";
import { announceInboxChanged } from "./capture-events";
import { confirmDownWords, ITEM_CHANGED, refusalWords, REVIEW_WORDS } from "./capture-messages";
import { confirmBodyOf, initialValuesOf, peopleNeedingRole, problemsOf, REQUIRED_FIELDS, type RequiredField } from "./review-values";
import { ReviewActionBar } from "./ReviewActionBar";
import { ReviewForm, type FieldControls } from "./ReviewForm";
import { SourceCard } from "./SourceCard";

interface ReviewEditorProps {
  client: CaptureClient;
  review: CaptureReviewView;
  source: CaptureSourceView | undefined;
  matchingSwitchedOn: boolean;
  /** F-020: the AI proposal, asked for by the page so that its header can say "AI suggestion". */
  proposal: ProposalLoad;
  /** Reads the item again after the hub said it had changed. */
  readAgain: () => Promise<void>;
  onSaved: (interactionId: string) => void;
  onDiscarded: () => void;
}

const DISMISS_FIRST_MARKS = ["automatic_reply", "no_known_stakeholder", "meeting_cancelled"];

export function ReviewEditor({ client, review, source, matchingSwitchedOn, proposal, readAgain, onSaved, onDiscarded }: ReviewEditorProps) {
  const types = useTypeChoices();
  const { state, save } = useSave();
  const [values, setValues] = useState(() => initialValuesOf(review));
  const [problems, setProblems] = useState<Partial<Record<RequiredField, string>>>({});
  const [rolesChecked, setRolesChecked] = useState(false);
  const [aiChecked, setAiChecked] = useState(false);
  const controls = useRef<FieldControls>({});
  const original = useRef<HTMLDivElement>(null);

  const opened = source?.outcome === "opened" ? source : undefined;
  // The opened original lists every file; the item itself may have left some out.
  const files = opened?.attachments ?? review.attachments;
  const filesNotListed = opened === undefined ? review.filesNotListedCount ?? 0 : 0;
  const sourceGone = source?.outcome === "source_gone" || review.marks.includes("source_gone");
  const needingRole = peopleNeedingRole(values.rows);
  // The original marks the parts the AI's summary used (FR-007). Only a shown proposal has a summary.
  const proposedView = proposal.status === "settled" && isShown(proposal.view) ? proposal.view : undefined;
  const highlights = proposedView === undefined ? [] : summaryOf(proposedView)?.spans ?? [];
  // The values still waiting for a decision. The words appear once confirm was pressed, and go as each value is decided.
  const waiting = proposedView === undefined ? [] : waitingValues(proposedView, values.decisions);
  const waitingWords = aiChecked && waiting.length > 0 ? AI_WORDS.unresolved(waiting.map(nameOfValue)) : undefined;

  const failedEntry = state.results.find((entry) => entry.result.state === "failed");
  const failed = failedEntry?.result;
  let failure: string | undefined;
  if (failed?.state === "failed" && !state.saving) {
    const changed = failed.kind === "conflict" && failed.field === undefined;
    const confirmDown = failedEntry?.call.id === "confirm" ? confirmDownWords(failed.kind, failed.field) : undefined;
    failure = changed
      ? ITEM_CHANGED
      : confirmDown ?? refusalWords(failed.kind, failed.field, failed.detail) ?? problemMessage(failed.kind, "save").lines.join(" ");
  }

  /**
   * Sends one change to the item. A "changed" answer (412) reads the item again, so the next try has its version. An
   * "already recorded" answer reads it again too, which shows who recorded it.
   */
  async function sendChange(id: string, value: string, send: (idempotencyKey: string) => Promise<void>): Promise<void> {
    await save([{
      id, label: "Interaction", value,
      send: async (idempotencyKey) => {
        try {
          await send(idempotencyKey);
        } catch (error) {
          const outOfDate = error instanceof RecordsProblem && error.kind === "conflict"
            && (error.field === undefined || error.field === "already_recorded");
          if (outOfDate) await readAgain();
          throw error;
        }
      },
    }]);
  }

  async function confirm() {
    const found = problemsOf(values);
    setProblems(found);
    setRolesChecked(true);
    const firstAtFault = REQUIRED_FIELDS.find((name) => found[name] !== undefined);
    if (firstAtFault !== undefined) controls.current[firstAtFault]?.focus();
    if (firstAtFault !== undefined) return;
    // F-020 AIC-04: every value shown needs a decision before anything is sent; the focus goes to the first one waiting.
    setAiChecked(true);
    if (waiting.length > 0) {
      document.getElementById(valueElementId(waiting[0].valueId))?.querySelector("button")?.focus();
      return;
    }
    if (needingRole.length > 0) return;

    const body = confirmBodyOf(values, review, files, types.hiddenFields ?? [], proposedView);
    await sendChange("confirm", JSON.stringify([review.version, body]), async (idempotencyKey) => {
      const result = await client.confirmItem({ idempotencyKey }, review.id, review.version, body);
      announceInboxChanged();
      onSaved(result.interactionId);
    });
  }

  async function discard() {
    await sendChange("dismiss", review.version, async (idempotencyKey) => {
      await client.dismissItem({ idempotencyKey }, review.id, review.version);
      announceInboxChanged();
      onDiscarded();
    });
  }

  function showSource() {
    original.current?.scrollIntoView({ block: "start" });
    original.current?.focus();
  }

  // An item that can only be dismissed gets no form: there would be no way to save what was typed into it.
  const canSave = review.canConfirm && !sourceGone;

  return (
    <>
      {review.marks.includes("note_masked") && <Callout tone="amber"><span role="status">{REVIEW_WORDS.noteMasked}</span></Callout>}
      {/* A OneNote page says it is gone in its own card, in its own words (the words here are about an email). */}
      {sourceGone && review.sourceType !== "onenote-page" && <Callout tone="amber"><span role="status">{REVIEW_WORDS.sourceGone}</span></Callout>}
      <div className="capture-cards">
        <div ref={original} tabIndex={-1} className="capture-original">
          <SourceCard review={review} source={source} matchingSwitchedOn={matchingSwitchedOn} formIsShown={canSave} highlights={highlights} />
        </div>
        {canSave && (
          <ReviewForm
            review={review} values={values} setValues={setValues} types={types} files={files} filesNotListed={filesNotListed}
            problems={problems} controls={controls.current} proposal={proposal} onShowSource={showSource}
            peopleError={rolesChecked && needingRole.length > 0 ? REVIEW_WORDS.roleNeeded(needingRole) : undefined}
          />
        )}
      </div>
      <ReviewActionBar
        marked={review.marks.some((mark) => DISMISS_FIRST_MARKS.includes(mark))}
        onConfirm={canSave ? () => void confirm() : undefined}
        confirmDisabled={filesNotListed > 0}
        onDiscard={() => void discard()}
        onReviewSource={showSource}
        busy={state.saving}
        problem={waitingWords ?? failure}
      />
    </>
  );
}
