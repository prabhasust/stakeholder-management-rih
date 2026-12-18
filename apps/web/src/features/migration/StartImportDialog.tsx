// F-033 T054 (FR-001 to FR-003, NFR-005; UI-02): the dialog that starts an import. The steward picks a template, a team and a
// sensitivity, then gives the file: a CSV chosen on this computer for an ARIA template (read here as text and sent whole in one
// request, never parsed for display) or a workbook path and table in their own drive for the S&E master spreadsheet. After
// staging it names the columns that were left out. Nothing about the file is kept once the dialog closes.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { RecordsProblem } from "../../shared/records/records-client";
import { problemMessage } from "../../shared/records/problem-messages";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import "../../shared/components/primitives.css";
import type { BatchStart, MappingTemplate, MigrationBatch } from "./migration-client";
import { useMigrationClient } from "./migration-session";

type Choice = { value: string; label: string };
const TEAMS: Choice[] = [{ value: "network", label: "Network" }, { value: "retail-facing", label: "Retail-facing" }];
const SENSITIVITIES: Choice[] = [{ value: "general", label: "General" }, { value: "sensitive", label: "Sensitive" }, { value: "restricted", label: "Restricted" }];

const FILE_NOT_IN_SHAPE = "That file isn't in the shape this template expects. Check the columns and try again.";

function failureWords(error: unknown): string {
  if (error instanceof RecordsProblem && error.kind === "bad_request" && error.field === "file") return FILE_NOT_IN_SHAPE;
  return problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "save").lines.join(" ");
}

function SelectField({ label, value, choices, onChange }: { label: string; value: string; choices: Choice[]; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {choices.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
    </div>
  );
}

interface StartImportDialogProps {
  onClose: () => void;
  /** The batch was staged and the steward is done with the dialog. */
  onStaged: (batch: MigrationBatch) => void;
}

export function StartImportDialog({ onClose, onStaged }: StartImportDialogProps) {
  const client = useMigrationClient();
  const headingId = useId();
  const fileId = useId();
  const pathId = useId();
  const tableId = useId();
  const [templates, setTemplates] = useState<MappingTemplate[]>();
  const [templateCode, setTemplateCode] = useState("");
  const [team, setTeam] = useState("network");
  const [sensitivity, setSensitivity] = useState("general");
  const [file, setFile] = useState<File>();
  const [path, setPath] = useState("");
  const [table, setTable] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [staged, setStaged] = useState<MigrationBatch>();

  useEffect(() => {
    client.listTemplates().then((found) => { setTemplates(found); setTemplateCode(found[0]?.code ?? ""); }, (error) => setProblem(failureWords(error)));
  }, [client]);

  const template = templates?.find((one) => one.code === templateCode);
  const fromWorkbook = template?.source === "se-master-spreadsheet";
  const ready = template !== undefined && (fromWorkbook ? path.trim() !== "" && table.trim() !== "" : file !== undefined);

  async function start() {
    if (template === undefined || saving) return;
    setSaving(true);
    setProblem(undefined);
    try {
      const common = { templateCode: template.code, scope: team as BatchStart["scope"], sensitivity: sensitivity as BatchStart["sensitivity"] };
      const body: BatchStart = fromWorkbook
        ? { ...common, workbook: { path: path.trim(), table: table.trim() } }
        : { ...common, csv: { fileName: file!.name, text: await file!.text() } };
      setStaged(await client.startBatch({ idempotencyKey: crypto.randomUUID() }, body));
    } catch (error) {
      setProblem(failureWords(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="start-import-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">Start an import</p>
      {staged !== undefined ? (
        <>
          <p role="status">Staged {staged.rowCount} rows from {staged.sourceName}.</p>
          {staged.discardedColumns.length > 0 && <p>Columns left out of this import: {staged.discardedColumns.join(", ")}</p>}
          <button type="button" className="button-primary" onClick={() => onStaged(staged)}>Open the batch</button>
        </>
      ) : (
        <>
          <SelectField label="Template" value={templateCode} choices={(templates ?? []).map((one) => ({ value: one.code, label: one.code }))} onChange={setTemplateCode} />
          <SelectField label="Team" value={team} choices={TEAMS} onChange={setTeam} />
          <SelectField label="Sensitivity" value={sensitivity} choices={SENSITIVITIES} onChange={setSensitivity} />
          {fromWorkbook ? (
            <>
              <label htmlFor={pathId}>Workbook path in your drive</label>
              <input id={pathId} value={path} maxLength={400} onChange={(event) => setPath(event.target.value)} />
              <label htmlFor={tableId}>Table</label>
              <input id={tableId} value={table} maxLength={100} onChange={(event) => setTable(event.target.value)} />
            </>
          ) : (
            <>
              <label htmlFor={fileId}>CSV file</label>
              <input id={fileId} type="file" accept=".csv,text/csv" onChange={(event) => setFile(event.target.files?.[0])} />
            </>
          )}
          {problem !== undefined && <p role="alert">{problem}</p>}
          <div className="register-buttons">
            <button type="button" className="button-primary" disabled={!ready || saving} onClick={() => { void start(); }}>{saving ? "Staging" : "Stage the file"}</button>
            <SecondaryButton label="Cancel" onClick={onClose} disabled={saving} />
          </div>
        </>
      )}
    </ModalCard>
  );
}
