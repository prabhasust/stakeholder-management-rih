// An interaction's page (F-016 UI-01; FR-016, FR-018, FR-025): the type, date, subject, status word, owner and
// sensitivity, the participants and roles table, the five text boxes, the topics and the source.
// - Its head is one card: F-013's record header with the actions at its right, then the content. The shell gives the page
//   its one `main` and `h1` (kept for screen readers: the subject is the title shown); the subject is the header's `h2`.
// - It does not use F-013's `RecordPage` itself, which reads the generic record door: that door has no people, roles or
//   topics.
// - A text box the user may not read says "Hidden", never nothing (FR-016); a box with no text says so.
// - "Add commitment", "Add issue" and "Add risk" are shown only when a later feature has filled the place and the door lists
//   it for the user (FR-025).
// - Edit is shown only when the door says the user may (`mayEdit`). There is no Delete: an interaction is archived or
//   soft-deleted, never hard-deleted (FR-025); "Soft delete" and "Archive" are shown as the door's hints say (UI-04).
// - A missing interaction and one the user may not open are the same page (FS-ACC-04).
import { useRef, useState, type ReactNode } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { MaskedValue } from "../../shared/components/MaskedValue";
import { ParticipantsTable } from "../../shared/timeline/ParticipantsTable";
import { SensitivityBadge, type SensitivityLevel } from "../../shared/components/SensitivityBadge";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton, SECONDARY_BUTTON_CLASS } from "../../shared/components/SecondaryButton";
import "../../shared/theme-components/theme-components.css";
import "./interactions.css";
import { formatDate, formatTime } from "../../shared/format/date-time";
import { useFollowUpPlaces } from "../../shared/timeline/timeline-place";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { RecordHeader } from "../../shared/records/RecordHeader";
import { recordPageSlotsOf } from "../../shared/records/record-page-slots";
import { RecordsProblem, type RecordView, type WriteAction } from "../../shared/records/records-client";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { UNDER_THE_BUTTONS } from "./action-bar-layout";
import { mayHaveBeenApplied, type InteractionView } from "./interaction-client";
import { interactionTypeIcon } from "./interaction-icon";
import { FORM_WORDS, interactionSaveMessage, knownRefusalOf } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";
import { RemoveInteraction } from "./RemoveInteraction";
import { SourcePanel } from "./SourcePanel";

type FieldName = keyof InteractionView["fields"];

/** The five text boxes, in the order the page shows them, with the words that name them. */
const FIELD_LABELS: readonly { name: FieldName; label: string }[] = [
  { name: "summary", label: "Summary" },
  { name: "notes", label: "Notes" },
  { name: "decisions", label: "Decisions" },
  { name: "outcomes", label: "Outcomes" },
  { name: "stakeholderViews", label: "Stakeholder views" },
];

const SOURCE_KIND_WORDS = { email: "Email", "calendar-event": "Calendar event", document: "Document" } as const;

/** A name with "(retired)" after it when the list no longer offers it, so an old record stays readable. A reference the
 *  register's contract allows to be null (one it could not resolve) is simply not listed. */
const withRetired = (value: { name: string; retired: boolean }) => (value.retired ? `${value.name} (retired)` : value.name);

function TextBox({ view, name, label }: { view: InteractionView; name: FieldName; label: string }) {
  const text = view.fields[name];
  let content: ReactNode;
  if (view.maskedFields.includes(name)) content = <MaskedValue />;
  else if (text === null || text === "") content = <span>{FORM_WORDS.noText}</span>;
  else content = <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{text}</p>;
  return (
    <section data-testid={`field-${name}`} className="theme-card interaction-card">
      <h3>{label}</h3>
      {content}
    </section>
  );
}

/** Everyone on the interaction: those with roles, then a draft's people who have none yet. */
function everyoneOn(view: InteractionView) {
  const withRole = new Set(view.people.map((person) => person.id));
  const waiting = (view.peopleWithoutRole ?? []).filter((person) => !withRole.has(person.id)).map((person) => ({ ...person, roles: [] }));
  return [...view.people, ...waiting];
}

function People({ view }: { view: InteractionView }) {
  const people = everyoneOn(view).map((person) => ({
    id: person.id, displayName: person.displayName, organisationName: person.organisationName,
    roles: person.roles.flatMap((role) => (role === null ? [] : [{ id: role.id, name: withRetired(role) }])),
  }));
  return (
    <section className="theme-card interaction-card">
      <h3>People</h3>
      <div data-testid="interaction-people">
        {people.length === 0 ? <p>{FORM_WORDS.noText}</p> : <ParticipantsTable people={people} noRoleWords={FORM_WORDS.noRoleYet} />}
      </div>
    </section>
  );
}

/**
 * The Confirm button of a draft and the rule beside it (UI-03; FR-021). One click is one action, so one Idempotency-Key is
 * made for it and a retry of the same click reuses it. A refusal is said in words and the draft stays a draft.
 */
function ConfirmDraft({ view, reload }: { view: InteractionView; reload: () => void }) {
  const client = useInteractionClient();
  const [state, setState] = useState<{ status: "idle" | "confirming" } | { status: "refused"; lines: readonly string[]; conflicted: boolean }>({ status: "idle" });
  const action = useRef<WriteAction | undefined>(undefined);

  async function confirm() {
    action.current ??= client.newWriteAction();
    setState({ status: "confirming" });
    try {
      await client.confirmInteraction(action.current, view.id, view.version);
      action.current = undefined;
      setState({ status: "idle" });
      reload();
    } catch (failure) {
      if (!(failure instanceof RecordsProblem)) throw failure;
      // The door names `people` and says which rule is not met; with no rule named the words say all three (FR-021).
      const peopleWords = knownRefusalOf(failure.detail) ?? FORM_WORDS.confirmRefused;
      const lines = failure.field === "people" ? [peopleWords] : interactionSaveMessage(failure).lines;
      // A refusal is final for this click; after an unknown outcome the next click is the same action and keeps its key.
      if (!mayHaveBeenApplied(failure.kind)) action.current = undefined;
      setState({ status: "refused", lines, conflicted: failure.kind === "conflict" });
    }
  }

  return (
    // `contents` puts the button straight into the action bar; the words take a whole line under the buttons.
    <div data-testid="confirm-draft" style={{ display: "contents" }}>
      <PrimaryButton label="Confirm" disabled={state.status === "confirming"} onClick={() => void confirm()} />
      <div style={UNDER_THE_BUTTONS}>
        <p style={{ margin: 0 }}>{FORM_WORDS.confirmRule}</p>
        {state.status === "refused" && <div role="alert">{state.lines.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}</div>}
        {state.status === "refused" && state.conflicted && <SecondaryButton label="Reload" onClick={reload} />}
      </div>
    </div>
  );
}

/** The three follow-up places, in the page's order, with the words that name them. */
const FOLLOW_UP_PLACES: readonly { place: InteractionView["interactionActions"]["followUpPlaces"][number]; label: string }[] = [
  { place: "add-commitment", label: "Add commitment" },
  { place: "add-issue", label: "Add issue" },
  { place: "add-risk", label: "Add risk" },
];

/**
 * Where follow-up work starts (UI-01; FR-025). A place is shown only when a feature has filled it and the door lists it for
 * this user, so an unfilled place, or one for a record the user may not create, is simply not here. Choosing one hands the
 * filling feature the interaction and each person with their roles, so the new record opens linked to them.
 */
function FollowUpPlaces({ view }: { view: InteractionView }) {
  const filled = useFollowUpPlaces();
  const shown = FOLLOW_UP_PLACES.flatMap(({ place, label }) => {
    const registration = filled.find((candidate) => candidate.place === place);
    return registration !== undefined && view.interactionActions.followUpPlaces.includes(place) ? [{ label, registration }] : [];
  });
  if (shown.length === 0) return null;
  const handOver = {
    interactionId: view.id,
    people: everyoneOn(view).map((person) => ({
      personId: person.id, displayName: person.displayName,
      roles: person.roles.flatMap((role) => (role === null ? [] : [{ roleId: role.id, roleName: role.name }])),
    })),
  };
  return (
    <section aria-label="Follow-up work" data-testid="follow-up-places" style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
      {shown.map(({ label, registration }) => <SecondaryButton key={label} label={label} onClick={() => registration.run(handOver)} />)}
    </section>
  );
}

/** The two facts under the header's name. The type is the header's type word, so it is not repeated here. */
const HEADER_FACTS = [{ field: "when", label: "Date and time" }, { field: "owner", label: "Owner" }] as const;

/** The interaction in the shape F-013's record header reads. Its read gives no trust facts, so the header shows no strip. */
function headerRecordOf(view: InteractionView): Omit<RecordView, "trust"> {
  return {
    id: view.id, table: "interaction", version: view.version, displayName: view.subject, state: "active",
    sensitivity: view.sensitivity, maskedFields: [], allowedActions: view.allowedActions,
    fields: { status: view.status, when: `${formatDate(view.occurredAt)}, ${formatTime(view.occurredAt)}`, owner: view.owner.displayName },
  };
}

/** Every action of the page in one bar (UI-01). Confirm is the one primary button; there is no Delete. */
function InteractionActions({ view, reload }: { view: InteractionView; reload: () => void }) {
  return (
    <div data-testid="record-actions" className="interaction-row">
      {view.interactionActions.mayConfirm && <ConfirmDraft view={view} reload={reload} />}
      {/* Edit opens a page, so it stays a link, drawn as the secondary action it is. */}
      {view.interactionActions.mayEdit && <InAppLink path={`/interactions/${view.id}/edit`} className={SECONDARY_BUTTON_CLASS}>Edit</InAppLink>}
      <FollowUpPlaces view={view} />
      <RemoveInteraction view={view} reload={reload} />
    </div>
  );
}

function InteractionFacts({ view, reload }: { view: InteractionView; reload: () => void }) {
  return (
    <article data-testid="record-page" data-record-id={view.id} className="interaction-page">
      {/* One card: who it is on the left and the page's actions at the top right (design-system.md 12.1). */}
      <div className="interaction-head">
        <RecordHeader
          record={headerRecordOf(view)} icon={<Icon name={interactionTypeIcon(view.type.code)} />} typeLabel={withRetired(view.type)} statusField="status" facts={HEADER_FACTS}
          marks={view.sensitivity !== "general" && <span data-testid="sensitivity-badge"><SensitivityBadge level={view.sensitivity as SensitivityLevel} /></span>}
        />
        <InteractionActions view={view} reload={reload} />
      </div>
      <People view={view} />
      {view.topics.length > 0 && (
        <section className="theme-card interaction-card">
          <h3>Topics</h3>
          <ul>{view.topics.map((topic) => topic !== null && <li key={topic.id}>{withRetired(topic)}</li>)}</ul>
        </section>
      )}
      {FIELD_LABELS.map(({ name, label }) => <TextBox key={name} view={view} name={name} label={label} />)}
      {view.source !== null && (
        <section className="theme-card interaction-card">
          <h3>Source</h3>
          <p>{SOURCE_KIND_WORDS[view.source.sourceType]}</p>
          <SourcePanel interactionId={view.id} sourceType={view.source.sourceType} />
        </section>
      )}
      {recordPageSlotsOf("interaction").documents?.(view)}
      {/* F-024 (CR-F024-04 B): the Documents tab, after F-018's card. */}
      {recordPageSlotsOf("interaction").documentsTab?.(view)}
    </article>
  );
}

/** @param id the interaction's id, from the address */
export function InteractionRecordPage({ id }: { id: string }) {
  const client = useInteractionClient();
  const { state, tryAgain } = useRegisterRead(`interaction:${id}`, () => client.getInteraction(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(view) => <InteractionFacts view={view} reload={tryAgain} />}</ReadStateView>;
}
