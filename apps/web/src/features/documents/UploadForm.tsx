// F-024 T068 (UI-03; FR-001, FR-004, FR-005, FR-026; design-system §12.4 form pattern): the upload form, opened over the
// Documents tab by its "Upload" action. It composes the shared form parts and adds no style of its own.
// - File (the browser's own picker, which is the device's picker on a phone), Title (filled from the file name and
//   editable), Document type (active types only), Document date and Topics (active ones, chosen ones as removable chips,
//   with F-016's topic chooser).
// - "Up to 4 MB. Allowed: …" names the active file types of the setting.
// - The backend decides everything: on 201 the document page opens with M-01, M-02 or M-26; a refusal is shown beside
//   its field (or above the buttons when it names none), and nothing the user chose or typed is lost.
import { useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { useNarrowScreen } from "../../shared/records/RecordPage";
import { navigate } from "../../shared/shell/routing";
import { ActionBar } from "../../shared/theme-components/ActionBar";
import { DateField, FormField, SelectField, TextInput, type Choice } from "../../shared/theme-components/form-fields";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { SectionTitle } from "../../shared/theme-components/SectionTitle";
import { TopicChooser } from "../interactions/TopicChooser";
import { ReadStateView } from "../register/ReadStateView";
import { FieldGrid, FormProblem } from "../register/register-form-parts";
import { useReferenceChoices } from "../register/useRegisterChoices";
import { useRegisterRead } from "../register/useRegisterRead";
import { leaveArrivalWords } from "./document-arrival";
import type { DocumentSettingsView, RecordKind, UploadResult } from "./document-client";
import { documentMessage } from "./document-messages";
import { documentPagePathOf } from "./document-paths";
import { useDocumentClient } from "./document-session";

type UploadField = "file" | "title" | "documentType" | "documentDate" | "topics";

/** The form field a refusal belongs to: the backend names the body's field; a file's name, size and kind are the File box. */
const FORM_FIELD_OF: Readonly<Record<string, UploadField>> = {
  content: "file", fileName: "file", parentTable: "file", title: "title", documentType: "documentType", documentDate: "documentDate", topics: "topics",
};

/** A file name without its last extension, as the title the form starts with. */
const titleFromFileName = (name: string) => name.replace(/\.[^.]*$/, "");

/** The file's bytes as base64, the way the upload door takes them. */
async function base64Of(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text = "";
  // In pieces, because one call with millions of arguments is too many for the browser.
  for (let start = 0; start < bytes.length; start += 0x8000) text += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  return btoa(text);
}

/** The active document types and the "Up to 4 MB. Allowed: …" words, from the settings. */
function choicesOf(settings: DocumentSettingsView): { types: Choice[]; allowedWords: string } {
  const types = (settings.types.value?.types ?? []).filter((type) => type.active).map((type) => ({ value: type.code, label: type.name }));
  const allowed = (settings.allowedFileTypes.value?.fileTypes ?? []).filter((type) => type.active).map((type) => type.name);
  return { types, allowedWords: `Up to 4 MB. Allowed: ${allowed.join(", ")}.` };
}

function UploadFields({ kind, recordId, settings, onClose }: { kind: RecordKind; recordId: string; settings: DocumentSettingsView; onClose: () => void }) {
  const client = useDocumentClient();
  const narrow = useNarrowScreen();
  const topics = useReferenceChoices("topic");
  const [file, setFile] = useState<File>();
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentDate, setDocumentDate] = useState("");
  const [chosenTopics, setChosenTopics] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ field?: UploadField; words: string }>();
  const { types, allowedWords } = choicesOf(settings);

  function chooseFile(chosen: File | undefined) {
    // The title follows the file until the user types their own.
    if (chosen && (title === "" || title === titleFromFileName(file?.name ?? ""))) setTitle(titleFromFileName(chosen.name));
    setFile(chosen);
  }

  async function upload() {
    setRefusal(undefined);
    setSending(true);
    try {
      const body = {
        parentTable: kind, parentId: recordId, title, documentType, documentDate, fileName: file?.name ?? "",
        content: file ? await base64Of(file) : "", topics: chosenTopics,
      };
      const result = await client.sendWrite(crypto.randomUUID(), { method: "POST", path: "/documents", body }) as UploadResult;
      const path = documentPagePathOf(result.document.driveId, result.document.itemId);
      leaveArrivalWords(path, documentMessage(result.outcome));
      navigate(path);
    } catch (problem) {
      const found = problem instanceof RecordsProblem ? problem : new RecordsProblem("unavailable");
      const words = found.detail ?? problemMessage(found.kind, "save").lines.join(" ");
      setRefusal({ field: found.field === undefined ? undefined : FORM_FIELD_OF[found.field], words });
    } finally {
      setSending(false);
    }
  }

  const errorOf = (field: UploadField) => (refusal?.field === field ? refusal.words : undefined);
  return (
    <form data-testid="upload-form" aria-labelledby="upload-form-heading" noValidate onSubmit={(event) => { event.preventDefault(); void upload(); }}>
      <FormField label="File" required error={errorOf("file")} announceError hint={allowedWords} control={(control) => (
        <input {...control} className="form-control" type="file" onChange={(event) => chooseFile(event.target.files?.[0])} />
      )} />
      <FieldGrid narrow={narrow}>
        <TextInput label="Title" required value={title} onChange={setTitle} error={errorOf("title")} announceError />
        <SelectField label="Document type" required value={documentType} onChange={setDocumentType} choices={types}
          placeholder="Choose a document type" error={errorOf("documentType")} announceError />
        <DateField label="Document date" required value={documentDate} onChange={setDocumentDate} error={errorOf("documentDate")} announceError />
      </FieldGrid>
      {/* The topics chooser F-016's interaction form uses: active topics to add, chosen ones as removable chips. */}
      <div data-testid="upload-topics">
        <TopicChooser active={topics.status === "ready" ? topics.choices : []} held={[]} selected={chosenTopics} onChange={setChosenTopics} />
        {errorOf("topics") && <p role="alert" className="form-error" data-testid="field-error"><Icon name="error" />{errorOf("topics")}</p>}
      </div>
      {refusal && refusal.field === undefined && <FormProblem message={{ lines: [refusal.words] }} />}
      <ActionBar
        secondary={<SecondaryButton label="Cancel" onClick={onClose} disabled={sending} />}
        primary={<button type="submit" className="button-primary" disabled={sending}>{sending ? "Uploading…" : "Upload"}</button>}
      />
    </form>
  );
}

/**
 * @param kind and recordId the record the document is uploaded to; it becomes the document's parent
 * @param onClose closes the form, leaving the tab as it was
 */
export function UploadForm({ kind, recordId, onClose }: { kind: RecordKind; recordId: string; onClose: () => void }) {
  const client = useDocumentClient();
  const { state, tryAgain } = useRegisterRead("document-settings", () => client.getDocumentSettings());
  return (
    <ModalCard labelledBy="upload-form-heading" testId="upload-dialog" onClose={onClose}>
      <SectionTitle id="upload-form-heading" title="Upload a document" />
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(settings) => <UploadFields kind={kind} recordId={recordId} settings={settings} onClose={onClose} />}
      </ReadStateView>
    </ModalCard>
  );
}
