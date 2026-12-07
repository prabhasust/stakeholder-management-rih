// The source choice on the interaction form (F-016 UI-02; FR-024). A source is one of three things:
// - No source;
// - an Email, chosen by pasting its Outlook link or id (only an email in the user's own mailbox can be added);
// - a Document, chosen from the documents the user may open, newest first, or by pasting its link when the list is full
//   or could not be got.
// The page only collects the choice. The door reads the source once as the user before it is kept, and says in words, beside
// this field, when it cannot be opened (`error`). A calendar event cannot be chosen until DEC-F016-09 is approved, so it is
// offered only when the interaction already has one, and then it is kept as it is.
import { useEffect, useState } from "react";
import { SelectField, TextField, type Choice, type FieldProps } from "../register/register-form-parts";
import type { SourceDocumentPage } from "./interaction-client";
import { SOURCE_FORM_WORDS } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";

export type SourceKind = "none" | "email" | "document" | "calendar-event";

/** What the user has chosen: the kind, and the link, id or document's reference that names the one item. */
export interface SourceChoice {
  kind: SourceKind;
  reference: string;
}

const KIND_CHOICES: readonly Choice[] = [
  { value: "none", label: SOURCE_FORM_WORDS.none },
  { value: "email", label: SOURCE_FORM_WORDS.email },
  { value: "document", label: SOURCE_FORM_WORDS.document },
];

type DocumentList = { status: "loading" } | { status: "failed" } | { status: "ready"; page: SourceDocumentPage };

/** The documents the user may open, asked for once when Document is chosen. */
function useSourceDocuments(wanted: boolean): DocumentList {
  const client = useInteractionClient();
  const [list, setList] = useState<DocumentList>({ status: "loading" });
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    setList({ status: "loading" });
    client.listSourceDocuments()
      .then((page) => { if (current) setList({ status: "ready", page }); })
      .catch(() => { if (current) setList({ status: "failed" }); });
    return () => { current = false; };
  }, [client, wanted]);
  return list;
}

/** `error` is the refusal of the chosen source, in words; the other two let it be announced and its field focused. */
interface SourceChooserProps extends Pick<FieldProps, "error" | "announceError" | "controlRef"> {
  value: SourceChoice;
  onChange: (choice: SourceChoice) => void;
  /** The kind of source the interaction already has, when it is being changed. */
  keptKind?: SourceKind;
}

export function SourceChooser({ value, onChange, error, announceError, controlRef, keptKind }: SourceChooserProps) {
  // Given to the one field that names the source, which is where a refusal is shown.
  const fault = { error, announceError, controlRef };
  const documents = useSourceDocuments(value.kind === "document");
  const kinds = keptKind === "calendar-event" ? [...KIND_CHOICES, { value: "calendar-event", label: SOURCE_FORM_WORDS.calendarKept }] : KIND_CHOICES;
  const keptAsIs = keptKind !== undefined && keptKind !== "none" && value.kind === keptKind && value.reference === "";
  const documentChoices: readonly Choice[] = documents.status === "ready"
    ? documents.page.documents.map((document) => ({ value: document.sourceLink, label: document.fileName }))
    : [];
  const isListed = documentChoices.some((choice) => choice.value === value.reference);
  const hasPasteBox = documents.status === "failed" || (documents.status === "ready" && !documents.page.complete);
  // A refusal is shown, and focused, where the source came from: the paste box for a pasted link or when there is no list.
  const faultsPasteBox = documents.status === "failed" || (hasPasteBox && !isListed && value.reference !== "");

  return (
    <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
      <legend style={{ fontWeight: "bold" }}>{SOURCE_FORM_WORDS.legend}</legend>
      <SelectField
        label={SOURCE_FORM_WORDS.kindLabel} value={value.kind} choices={kinds}
        onChange={(kind) => onChange({ kind: kind as SourceKind, reference: "" })}
        hint={keptAsIs ? SOURCE_FORM_WORDS.kept : undefined}
        {...(value.kind === "none" || value.kind === "calendar-event" ? fault : {})}
      />
      {value.kind === "email" && (
        <TextField
          label={SOURCE_FORM_WORDS.emailLabel} hint={SOURCE_FORM_WORDS.emailHint} value={value.reference} {...fault}
          onChange={(reference) => onChange({ kind: "email", reference })}
        />
      )}
      {value.kind === "document" && (
        <>
          {documents.status === "loading" && <p role="status">{SOURCE_FORM_WORDS.documentsLoading}</p>}
          {documents.status === "ready" && (
            <SelectField
              label={SOURCE_FORM_WORDS.documentLabel} value={isListed ? value.reference : ""}
              choices={documentChoices} placeholder={SOURCE_FORM_WORDS.documentPlaceholder}
              hint={documents.page.complete ? undefined : SOURCE_FORM_WORDS.documentsMore} {...(faultsPasteBox ? {} : fault)}
              onChange={(reference) => onChange({ kind: "document", reference })}
            />
          )}
          {documents.status === "failed" && <p role="alert" style={{ margin: 0 }}>{SOURCE_FORM_WORDS.documentsFailed}</p>}
          {hasPasteBox && (
            <TextField
              label={SOURCE_FORM_WORDS.documentLinkLabel} value={isListed ? "" : value.reference}
              {...(faultsPasteBox ? fault : {})} onChange={(reference) => onChange({ kind: "document", reference })}
            />
          )}
        </>
      )}
    </fieldset>
  );
}
