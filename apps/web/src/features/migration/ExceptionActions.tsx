// F-033 T055 (FR-011, NFR-005; UI-04): the exceptions of a batch, one card each. A card shows the row's mapped data, the check
// that failed in words, the proposed match (a name and link only when the backend returned a name, which it does only for a
// record the steward may open) and the actions the backend allowed: Accept, Merge, Reject, with an optional note. The pickers
// search only through the register's search, so they list only records the steward may open. The backend decides again.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { recordPathOf } from "../register/register-paths";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";
import { Callout } from "../../shared/theme-components/Callout";
import { Fact, FactList } from "../../shared/theme-components/FactList";
import { TextArea } from "../../shared/theme-components/form-fields";
import type { MigrationRow, RowAction } from "./migration-client";
import { exceptionWords, fieldLabel, MIGRATION_WORDS, migrationRefusalWords, refusalCodeOf } from "./migration-messages";

export type SearchRecords = (kind: "organisation" | "person", keyword: string) => Promise<FoundRecord[]>;

interface ExceptionActionsProps {
  rows: readonly MigrationRow[];
  /** Sends the steward's action. It throws when the backend refuses. */
  onAct: (rowId: string, body: RowAction) => Promise<void>;
  search: SearchRecords;
}

function RowData({ row }: { row: MigrationRow }) {
  return (
    <FactList>
      {Object.entries(row.rowData).map(([field, value]) => (
        <Fact key={field} label={fieldLabel(field)}>{row.maskedFields.includes(field) ? MIGRATION_WORDS.hidden : value ?? ""}</Fact>
      ))}
    </FactList>
  );
}

function ProposedMatch({ row }: { row: MigrationRow }) {
  const match = row.matchResult;
  if (match?.targetName === undefined || match.target === undefined) return null;
  // A record of an organisation row is an organisation; the other file kinds match people.
  const kind = row.exceptionReason === "organisation-not-matched" ? "organisation" : "person";
  return <p>Possible match: <InAppLink path={recordPathOf(kind, match.target)}>{match.targetName}</InAppLink></p>;
}

function ExceptionCard({ row, onAct, search }: { row: MigrationRow } & Pick<ExceptionActionsProps, "onAct" | "search">) {
  const [note, setNote] = useState("");
  const [organisation, setOrganisation] = useState<FoundRecord>();
  const [person, setPerson] = useState<FoundRecord>();
  const [refusal, setRefusal] = useState<string>();
  const needsOrganisation = row.exceptionReason === "organisation-not-matched";
  const proposedTarget = row.matchResult?.target;
  const mergeTarget = proposedTarget ?? person?.id;

  async function send(body: RowAction) {
    setRefusal(undefined);
    try {
      await onAct(row.id, note.trim() === "" ? body : { ...body, note: note.trim() });
    } catch (error) {
      // A code with no approved words gets the general words; no code or number is ever shown.
      setRefusal(migrationRefusalWords(refusalCodeOf(error)) ?? "That didn't go through. Try again.");
    }
  }

  return (
    <li data-testid="exception-row" className="card-stack compact-buttons">
      <h3>Row {row.rowNumber}</h3>
      <RowData row={row} />
      <Callout tone="amber">{exceptionWords(row.exceptionReason)}</Callout>
      <ProposedMatch row={row} />
      {row.actions.includes("accept") && needsOrganisation && (
        <RecordSearch label="Search organisations" search={(keyword) => search("organisation", keyword)} chosen={organisation} onChoose={setOrganisation} />
      )}
      {row.actions.includes("merge") && proposedTarget === undefined && (
        <RecordSearch label="Search people" search={(keyword) => search("person", keyword)} chosen={person} onChoose={setPerson} />
      )}
      <TextArea label="Note" value={note} maxLength={500} onChange={setNote} />
      {refusal !== undefined && <p role="alert">{refusal}</p>}
      <div className="record-cell-group">
        {row.actions.includes("accept") && (
          <SecondaryButton label="Accept" disabled={needsOrganisation && organisation === undefined}
            onClick={() => { void send(needsOrganisation ? { action: "accept", chosenOrganisation: organisation!.id } : { action: "accept" }); }} />
        )}
        {row.actions.includes("merge") && (
          <SecondaryButton label="Merge" disabled={mergeTarget === undefined}
            onClick={() => { void send({ action: "merge", mergeTarget: mergeTarget! }); }} />
        )}
        {row.actions.includes("reject") && <SecondaryButton label="Reject" onClick={() => { void send({ action: "reject" }); }} />}
      </div>
    </li>
  );
}

export function ExceptionActions({ rows, onAct, search }: ExceptionActionsProps) {
  if (rows.length === 0) return <p className="panel-note">{MIGRATION_WORDS.noExceptions}</p>;
  return (
    <ul aria-label="Exceptions" className="band-panel-body plain-list line-blocks">
      {rows.map((row) => <ExceptionCard key={row.id} row={row} onAct={onAct} search={search} />)}
    </ul>
  );
}
