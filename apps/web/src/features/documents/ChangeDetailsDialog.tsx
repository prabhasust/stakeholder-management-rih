// F-024 T082 (UI-04; FR-007, FR-018, FR-026; design-system §12.4 form pattern): the "Change details" dialog of the
// document page. It composes the shared dialog card and form parts and adds no style of its own.
// - Title, Document type (the active types, plus the type the document holds marked "(retired)" when it is no longer
//   in use), Document date and Topics (F-016's chooser: active topics to add, held ones as chips, a retired one marked).
// - Save sends only the fields that changed, with If-Match set to the version the page was read at; the backend decides
//   everything again. A refusal is shown beside its field (or above the buttons when it names none) and nothing the
//   user typed or chose is lost.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { DateField, SelectField, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { SectionTitle } from "../../shared/theme-components/SectionTitle";
import { TopicChooser, type HeldTopic } from "../interactions/TopicChooser";
import { ReadStateView } from "../register/ReadStateView";
import { FieldGrid, FormProblem } from "../register/register-form-parts";
import { useReferenceChoices } from "../register/useRegisterChoices";
import { useRegisterRead } from "../register/useRegisterRead";
import type { DocumentPageView, DocumentSettingsView } from "./document-client";
import { documentPagePathOf } from "./document-paths";
import { useDocumentClient } from "./document-session";

type ChangeField = "title" | "documentType" | "documentDate" | "topics";
const CHANGE_FIELDS: readonly string[] = ["title", "documentType", "documentDate", "topics"];

/** The active types, and the held type marked "(retired)" when the list no longer offers it. */
function typeChoicesOf(settings: DocumentSettingsView, held: DocumentPageView["details"]["documentType"]): Choice[] {
  const active = (settings.types.value?.types ?? []).filter((type) => type.active).map((type) => ({ value: type.code, label: type.name }));
  if (active.some((choice) => choice.value === held.code)) return active;
  return [...active, { value: held.code, label: held.retired ? `${held.name} (retired)` : held.name }];
}

const sameTopics = (one: readonly string[], other: readonly string[]) => one.length === other.length && one.every((id) => other.includes(id));

function ChangeFields({ view, settings, onDone, onClose }: {
  view: DocumentPageView; settings: DocumentSettingsView; onDone: () => void; onClose: () => void;
}) {
  const client = useDocumentClient();
  const narrow = useNarrowScreen();
  const topics = useReferenceChoices("topic");
  const { details } = view;
  const heldTopics: HeldTopic[] = details.topics.flatMap((topic) => (topic === null ? [] : [topic]));
  const [title, setTitle] = useState(details.title);
  const [documentType, setDocumentType] = useState(details.documentType.code);
  const [documentDate, setDocumentDate] = useState(details.documentDate);
  const [chosenTopics, setChosenTopics] = useState(heldTopics.map((topic) => topic.id));
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ field?: ChangeField; words: string }>();

  /** Only what the user changed: the backend changes only the fields sent. */
  function changedFields(): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    if (title !== details.title) body.title = title;
    if (documentType !== details.documentType.code) body.documentType = documentType;
    if (documentDate !== details.documentDate) body.documentDate = documentDate;
    if (!sameTopics(chosenTopics, heldTopics.map((topic) => topic.id))) body.topics = chosenTopics;
    return body;
  }

  async function save() {
    const body = changedFields();
    // Nothing changed: there is nothing to send.
    if (Object.keys(body).length === 0) return onClose();
    setRefusal(undefined);
    setSending(true);
    try {
      await client.sendWrite(crypto.randomUUID(), { method: "PATCH", path: documentPagePathOf(view.driveId, view.itemId), body, ifMatch: view.version });
      onDone();
    } catch (problem) {
      const found = problem instanceof RecordsProblem ? problem : new RecordsProblem("unavailable");
      // A document refusal (400) carries its own message words (M-07 to M-09, M-18); every other problem uses F-013's
      // save words unchanged (document-screens-ui.md, Messages).
      const ownWords = found.kind === "bad_request" ? found.detail : undefined;
      const words = ownWords ?? problemMessage(found.kind, "save").lines.join(" ");
      const field = found.field !== undefined && CHANGE_FIELDS.includes(found.field) ? found.field as ChangeField : undefined;
      setRefusal({ field, words });
    } finally {
      setSending(false);
    }
  }

  const errorOf = (field: ChangeField) => (refusal?.field === field ? refusal.words : undefined);
  return (
    <form aria-labelledby="change-details-heading" noValidate onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <FieldGrid narrow={narrow}>
        <TextInput label="Title" required value={title} onChange={setTitle} error={errorOf("title")} announceError />
        <SelectField label="Document type" required value={documentType} onChange={setDocumentType} choices={typeChoicesOf(settings, details.documentType)}
          error={errorOf("documentType")} announceError />
        <DateField label="Document date" required value={documentDate} onChange={setDocumentDate} error={errorOf("documentDate")} announceError />
      </FieldGrid>
      <div data-testid="change-topics">
        <TopicChooser active={topics.status === "ready" ? topics.choices : []} held={heldTopics} selected={chosenTopics} onChange={setChosenTopics} />
        {errorOf("topics") && <p role="alert" className="form-error" data-testid="field-error"><Icon name="error" />{errorOf("topics")}</p>}
      </div>
      {refusal && refusal.field === undefined && <FormProblem message={{ lines: [refusal.words] }} />}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={onClose} disabled={sending} />}
        primary={<button type="submit" className="button-primary" disabled={sending}>{sending ? "Saving" : "Save"}</button>}
      />
    </form>
  );
}

/**
 * @param view the document page as it was read; its version goes in If-Match
 * @param onDone the change was saved: the page reads the document again
 */
export function ChangeDetailsDialog({ view, onDone, onClose }: { view: DocumentPageView; onDone: () => void; onClose: () => void }) {
  const client = useDocumentClient();
  const { state, tryAgain } = useRegisterRead("document-settings", () => client.getDocumentSettings());
  return (
    <ModalCard labelledBy="change-details-heading" testId="change-details-dialog" onClose={onClose}>
      <SectionTitle id="change-details-heading" title="Change details" />
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(settings) => <ChangeFields view={view} settings={settings} onDone={onDone} onClose={onClose} />}
      </ReadStateView>
    </ModalCard>
  );
}
