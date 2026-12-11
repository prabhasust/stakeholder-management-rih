// The simulated-only proving record page (F-013 DEC-F013-02, research R-14, R-16): the record page building block over
// the proving tables, so Story 3 can be shown and tested in the started system. Not a screen for a record type (spec
// A-02). Actions: Refresh (reads the record again), Edit (opens the proving form) and Export (proving words only; F-013
// builds no export). Each shows only when the record's allowedActions hold it.
import { useState } from "react";
import type { DetailField } from "../../shared/records/DetailSections";
import { FieldValue } from "../../shared/records/FieldValue";
import { InPlaceField, RecordForm, type SendFieldChange } from "../../shared/records/RecordForm";
import { RecordPage, useNarrowScreen, type RecordPageAction, type RecordPageProps } from "../../shared/records/RecordPage";
import type { RecordView } from "../../shared/records/records-client";
import { useRecordsSession } from "../../shared/records/records-context";
import { SaveIndicatorProvider } from "../../shared/records/save-indicator";
import type { ProvingRecordTable } from "./proving-routes";

type PageShape = Pick<RecordPageProps, "typeLabel" | "headerFacts" | "statusField" | "detailSections">;

/** What each proving record page shows. Fields are the canonical names the record doors offer. */
export const PROVING_RECORD_PAGES: Record<ProvingRecordTable, PageShape> = {
  issue: {
    typeLabel: "Issue",
    statusField: "status",
    headerFacts: [{ field: "issueType", label: "Type" }],
    detailSections: [
      { title: "Details", fields: [
        { field: "title", label: "Title", editable: true, required: true, hint: "A short name people will recognise." },
        { field: "issueType", label: "Type" },
        // F-034 CR-15: the category shows by its current name, with "(Retired)" when it no longer is offered.
        { field: "category", label: "Category" },
        { field: "status", label: "Status" },
        { field: "stateOfPlay", label: "State of play", editable: true },
      ] },
      { title: "Description", fields: [{ field: "description", label: "Description" }] },
    ],
  },
  organisation: {
    typeLabel: "Organisation",
    statusField: "status",
    headerFacts: [{ field: "organisationType", label: "Type" }, { field: "nextReviewDate", label: "Next review", kind: "date" }],
    detailSections: [
      { title: "Details", fields: [
        { field: "name", label: "Name" },
        { field: "organisationType", label: "Type" },
        { field: "status", label: "Status" },
        { field: "nextReviewDate", label: "Next review", kind: "date" },
      ] },
    ],
  },
  commitment: {
    typeLabel: "Commitment",
    statusField: "status",
    headerFacts: [{ field: "dueDate", label: "Due", kind: "date" }],
    detailSections: [
      { title: "Details", fields: [
        { field: "title", label: "Title" },
        { field: "status", label: "Status" },
        { field: "dueDate", label: "Due", kind: "date" },
        { field: "description", label: "Description" },
      ] },
    ],
  },
  interaction: {
    typeLabel: "Interaction",
    statusField: "status",
    headerFacts: [{ field: "interactionType", label: "Type" }, { field: "occurredAt", label: "When", kind: "date" }],
    detailSections: [
      { title: "Details", fields: [
        { field: "subject", label: "Subject" },
        { field: "interactionType", label: "Type" },
        { field: "occurredAt", label: "When", kind: "date" },
        { field: "status", label: "Status" },
        { field: "summary", label: "Summary" },
      ] },
      { title: "Notes and views", fields: [
        { field: "notes", label: "Notes" },
        { field: "stakeholderViews", label: "Stakeholder views" },
        { field: "sentiment", label: "Sentiment" },
      ] },
    ],
  },
};

const EXPORT_WORDS = "Export is not part of the proving page.";

/** The fields of a page that may change, from its detail sections. */
function editableFields(table: ProvingRecordTable): DetailField[] {
  return PROVING_RECORD_PAGES[table].detailSections.flatMap((section) => section.fields.filter((field) => field.editable === true));
}

/** A field's value as text for an input; anything that is not text (masked, empty) starts empty. */
function textOf(record: RecordView, field: string): string {
  const value = record.fields[field];
  return typeof value === "string" ? value : "";
}

export function ProvingRecordPage({ table, id }: { table: ProvingRecordTable; id: string }) {
  const { client } = useRecordsSession();
  const narrow = useNarrowScreen();
  const [saveStatus, setSaveStatus] = useState("");
  const [editing, setEditing] = useState(false);
  const fields = editableFields(table);

  /**
   * Sends one field change through the test-only proving door (DEC-F013-01). The version the user saw goes as If-Match;
   * after a success the next call of the same action uses the version the door returned (FR-026).
   */
  function senderFor(record: RecordView): SendFieldChange {
    let version = record.version;
    return async (field, value, idempotencyKey) => {
      const reply = (await client.sendWrite({ idempotencyKey }, {
        method: "PATCH",
        path: `/api/test/records/${encodeURIComponent(table)}/${encodeURIComponent(record.id)}`,
        body: { field, value },
        ifMatch: version,
      })) as { version?: unknown };
      if (typeof reply?.version === "string") version = reply.version;
    };
  }

  // "Saved" is said by useSave through the SaveIndicatorProvider below, and cleared there when any save starts (B5).
  function saved(reload: () => void) {
    setEditing(false);
    reload();
  }

  const actions: RecordPageAction[] = [
    { id: "refresh", label: "Refresh", action: "view", run: ({ reload }) => reload() },
    { id: "edit", label: "Edit", action: "edit", run: () => { setSaveStatus(""); setEditing(true); } },
    { id: "export", label: "Export", action: "export", run: () => setSaveStatus(EXPORT_WORDS) },
  ];
  return (
    <SaveIndicatorProvider onChange={setSaveStatus}>
      <RecordPage
        // A new record starts a new page: nothing of the last one stays.
        key={`${table}/${id}`}
        table={table}
        id={id}
        {...PROVING_RECORD_PAGES[table]}
        tabs={[{ id: "related", label: "Related", content: <p>Related records are added by later features.</p> }]}
        actions={actions}
        saveStatus={saveStatus}
        editor={({ record, reload }) => editing && fields.length > 0 && record.allowedActions.includes("edit") ? (
          <RecordForm
            fields={fields}
            shown={Object.fromEntries(fields.map((field) => [field.field, textOf(record, field.field)]))}
            sendChange={senderFor(record)}
            onSaved={() => saved(reload)}
            onCancel={() => setEditing(false)}
            onReload={reload}
            narrow={narrow}
          />
        ) : null}
        // The pencil: an editable field changes in place, when the user may edit and the full form is not open.
        fieldContent={(field, { record, reload }) => field.editable === true && !editing && record.allowedActions.includes("edit") ? (
          <InPlaceField field={field} shown={textOf(record, field.field)} sendChange={senderFor(record)} onSaved={() => saved(reload)} onReload={reload}>
            <FieldValue record={record} field={field.field} kind={field.kind} />
          </InPlaceField>
        ) : undefined}
      />
    </SaveIndicatorProvider>
  );
}
