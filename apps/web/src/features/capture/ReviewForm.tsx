// The card "Review record" (F-018 FR-014, FR-015; UI contract section 2): everything the interaction will hold, all of
// it changeable. It is not a <form> element: only "Confirm and save" in the action bar sends it. Notes and stakeholder
// views show as "Hidden" to a user without the profile, and no text box is offered until that is known.
import { useState, type Dispatch, type SetStateAction } from "react";
import { Icon } from "../../shared/components/Icon";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { Card } from "../../shared/theme-components/Card";
import { SelectField, TextArea, TextInput } from "../../shared/theme-components/form-fields";
import { TEXT_LABELS, type TextFieldName } from "../interactions/interaction-form-values";
import { FORM_WORDS } from "../interactions/interaction-messages";
import { LoadStatus } from "../interactions/LoadStatus";
import { TopicChooser } from "../interactions/TopicChooser";
import type { TypeChoices } from "../interactions/useTypeChoices";
import { SENSITIVITY_CHOICES, TEAM_CHOICES } from "../register/register-form-parts";
import { useReferenceChoices } from "../register/useRegisterChoices";
import { AI_WORDS } from "./ai/ai-capture-messages";
import { ProposalPanel } from "./ai/ProposalPanel";
import { isShown } from "./ai/proposal-values";
import { acceptAll, decide } from "./ai/value-decisions";
import type { ProposalLoad } from "./ai/useProposal";
import { AttachmentChoices } from "./AttachmentChoices";
import type { CaptureReviewView, ProposedAttachment } from "./capture-client";
import { REVIEW_WORDS } from "./capture-messages";
import { PeopleSection } from "./PeopleSection";
import { isKept, type RequiredField, type ReviewValues } from "./review-values";

/** The order of the text boxes (UI contract section 2). */
const TEXT_ORDER: readonly TextFieldName[] = ["summary", "notes", "stakeholderViews", "decisions", "outcomes"];
/** The two boxes that hold opinion, and so carry the professional-and-factual reminder. */
const OPINION_FIELDS: readonly TextFieldName[] = ["notes", "stakeholderViews"];

export type FieldControls = Partial<Record<RequiredField, HTMLInputElement | HTMLSelectElement | null>>;

interface ReviewFormProps {
  review: CaptureReviewView;
  values: ReviewValues;
  setValues: Dispatch<SetStateAction<ReviewValues>>;
  types: TypeChoices;
  files: readonly ProposedAttachment[];
  filesNotListed: number;
  problems: Partial<Record<RequiredField, string>>;
  peopleError?: string;
  controls: FieldControls;
  /** F-020: what the AI proposed, and how to reach the original its summary cites. */
  proposal: ProposalLoad;
  onShowSource: () => void;
}

/** The "AI-generated" chip of the suggested record's card (FR-009): icon and words together. */
function GeneratedChip() {
  return <span className="chip chip-ai"><Icon name="ai" /><span>{AI_WORDS.generatedChip}</span></span>;
}

export function ReviewForm({ review, values, setValues, types, files, filesNotListed, problems, peopleError, controls, proposal, onShowSource }: ReviewFormProps) {
  const suggested = proposal.status === "settled" && isShown(proposal.view);
  // The proposal the person is deciding about; absent when none is shown.
  const proposedView = proposal.status === "settled" && suggested ? proposal.view : undefined;
  const [roleAttempt, setRoleAttempt] = useState(0);
  const roles = useReferenceChoices("role", roleAttempt);
  const topics = useReferenceChoices("topic");

  const field = (name: RequiredField) => ({
    required: true,
    value: values[name],
    error: problems[name],
    onChange: (value: string) => setValues((current) => ({ ...current, [name]: value })),
    controlRef: (element: HTMLInputElement | HTMLSelectElement | null) => { controls[name] = element; },
  });
  const setText = (name: TextFieldName) => (value: string) => setValues((current) => ({ ...current, texts: { ...current.texts, [name]: value } }));

  return (
    <Card title={suggested ? AI_WORDS.suggestedFormTitle : REVIEW_WORDS.formTitle} aside={suggested ? <GeneratedChip /> : undefined}>
      <ProposalPanel
        proposal={proposal} sourceType={review.sourceType} onShowSource={onShowSource} decisions={values.decisions}
        roleChoices={roles.status === "ready" ? roles.choices : undefined}
        onDecide={(shown, decision) => { if (proposedView) setValues((current) => decide(current, proposedView, shown, decision)); }}
        onAcceptAll={() => { if (proposedView) setValues((current) => acceptAll(current, proposedView)); }}
      />
      {/* The fields in sections, short ones side by side on a wide card (owner, 15 Dec 2026). */}
      <div className="capture-fields">
        <h3 className="capture-form-section">{REVIEW_WORDS.sectionDetails}</h3>
        <TextInput label="Title" {...field("title")} />
        <div className="capture-field-pair">
          <SelectField label="Type" {...field("type")} choices={types.choices} placeholder="Choose a type" />
          <TextInput label="Date and time" type="datetime-local" {...field("occurredAt")} />
        </div>
        <LoadStatus
          isLoading={types.isLoading} isFailed={types.failed} loadingWords={FORM_WORDS.typesLoading}
          failedWords={FORM_WORDS.typesFailed} retryLabel="Try again" onTryAgain={types.tryAgain}
        />
        <LoadStatus
          isLoading={roles.status === "loading"} isFailed={roles.status === "failed"} loadingWords={FORM_WORDS.rolesLoading}
          failedWords={FORM_WORDS.rolesFailed} retryLabel="Try the roles again" onTryAgain={() => setRoleAttempt((count) => count + 1)}
        />
        <PeopleSection
          review={review} rows={values.rows} onChange={(rows) => setValues((current) => ({ ...current, rows }))}
          roles={roles.status === "ready" ? roles.choices : undefined} error={peopleError}
          aiNotKnownNames={proposal.status === "settled" && suggested ? proposal.view.notKnownNames : undefined}
        />
        {types.hiddenFields !== undefined && <h3 className="capture-form-section">{REVIEW_WORDS.sectionDiscussed}</h3>}
        {types.hiddenFields !== undefined && TEXT_ORDER.map((name) => (types.hiddenFields?.some((hidden) => hidden === name) ? (
          <div key={name} className="form-field">
            <span className="form-label">{TEXT_LABELS[name]}</span>
            <MaskedValue />
          </div>
        ) : (
          <TextArea
            key={name} label={TEXT_LABELS[name]} value={values.texts[name]} onChange={setText(name)} maxLength={4000}
            hint={OPINION_FIELDS.includes(name) ? FORM_WORDS.reminder : undefined}
          />
        )))}
        <TopicChooser
          active={topics.status === "ready" ? topics.choices : []} held={[]} selected={values.topics}
          onChange={(selected) => setValues((current) => ({ ...current, topics: selected }))}
        />
        <h3 className="capture-form-section">{REVIEW_WORDS.sectionAccess}</h3>
        <div className="capture-field-pair">
          <SelectField
            label={REVIEW_WORDS.whoCanSee} {...field("team")} placeholder="Choose a team"
            choices={TEAM_CHOICES.filter((team) => review.scopeChoices.some((allowed) => allowed === team.value))}
          />
          <SelectField
            label="Sensitivity" {...field("sensitivity")} placeholder="Choose a sensitivity"
            choices={SENSITIVITY_CHOICES.filter((level) => review.sensitivityChoices.some((allowed) => allowed === level.value))}
          />
        </div>
        <AttachmentChoices
          files={files} notListed={filesNotListed} isKept={(file) => isKept(values, file)}
          onKeep={(file, keep) => setValues((current) => ({ ...current, keep: { ...current.keep, [file.attachmentKey]: keep } }))}
        />
      </div>
    </Card>
  );
}
