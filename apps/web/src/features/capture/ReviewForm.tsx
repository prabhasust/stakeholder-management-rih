// The card "Review record" (F-018 FR-014, FR-015; UI contract section 2): everything the interaction will hold, all of
// it changeable. It is not a <form> element: only "Confirm and save" in the action bar sends it. Notes and stakeholder
// views show as "Hidden" to a user without the profile, and no text box is offered until that is known.
import { useState, type Dispatch, type SetStateAction } from "react";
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
}

export function ReviewForm({ review, values, setValues, types, files, filesNotListed, problems, peopleError, controls }: ReviewFormProps) {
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
    <Card title={REVIEW_WORDS.formTitle}>
      <div className="capture-fields">
        <TextInput label="Title" {...field("title")} />
        <SelectField label="Type" {...field("type")} choices={types.choices} placeholder="Choose a type" />
        <TextInput label="Date and time" type="datetime-local" {...field("occurredAt")} />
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
        />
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
        <SelectField
          label={REVIEW_WORDS.whoCanSee} {...field("team")} placeholder="Choose a team"
          choices={TEAM_CHOICES.filter((team) => review.scopeChoices.some((allowed) => allowed === team.value))}
        />
        <SelectField
          label="Sensitivity" {...field("sensitivity")} placeholder="Choose a sensitivity"
          choices={SENSITIVITY_CHOICES.filter((level) => review.sensitivityChoices.some((allowed) => allowed === level.value))}
        />
        <AttachmentChoices
          files={files} notListed={filesNotListed} isKept={(file) => isKept(values, file)}
          onKeep={(file, keep) => setValues((current) => ({ ...current, keep: { ...current.keep, [file.attachmentKey]: keep } }))}
        />
      </div>
    </Card>
  );
}
