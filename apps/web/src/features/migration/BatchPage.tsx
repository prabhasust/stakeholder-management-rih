// F-033 T055 (FR-011, NFR-005; UI-03): one batch. The summary, the progress of the step that is running in words (held in
// memory only), the steps the batch's status allows (Check, Load, Sign off), the refusal words, and the tabs Exceptions, All
// rows, Conflict report and Reconciliation. Nothing about the batch, its file or its rows is kept in browser storage.
import { useCallback, useEffect, useId, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { StatusChip } from "../../shared/components/StatusChip";
import { Tabs, type TabSpec } from "../../shared/components/Tabs";
import { formatDate } from "../../shared/format/date-time";
import { RecordsProblem } from "../../shared/records/records-client";
import { problemMessage } from "../../shared/records/problem-messages";
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { Card } from "../../shared/theme-components/Card";
import { HeaderCard } from "../../shared/theme-components/HeaderCard";
import { ExceptionActions } from "./ExceptionActions";
import { BatchRowsTable, ConflictTable, ReconciliationTable } from "./BatchTabs";
import type { MigrationBatch, MigrationRow, RowAction } from "./migration-client";
import { countsWords, migrationRefusalWords, refusalCodeOf, SOURCE_WORDS, STATUS_TONES, STATUS_WORDS } from "./migration-messages";
import { useMigrationClient } from "./migration-session";
import { useRegisterClient } from "../register/register-session";
import type { FoundRecord } from "../risks/RecordSearch";

/** The step that is running and how far it has got; it is shown, never stored. */
export interface StepShown {
  step: "check" | "load";
  done: number;
  remaining: number;
}

interface BatchViewProps {
  batch: MigrationBatch;
  progress: StepShown | undefined;
  /** The 409 code of a refused step, when it is one this screen has words for. */
  refusal: string | undefined;
  onCheck: () => void;
  onLoad: () => void;
  onSignOff: () => void;
  children?: React.ReactNode;
}

const STEP_WORDS = { check: "Checked", load: "Loaded" } as const;

/** Which step the batch's status allows next. Each is also refused by the backend when it is not allowed. */
function nextStep(batch: MigrationBatch): "check" | "load" | "sign-off" | undefined {
  if (batch.status === "staged" || batch.status === "checking") return "check";
  if (batch.status === "checked" || batch.status === "loading") return "load";
  if (batch.status === "loaded") return "sign-off";
  return undefined;
}

const STEP_BUTTONS = { check: "Check", load: "Load", "sign-off": "Sign off" } as const;

export function BatchView({ batch, progress, refusal, onCheck, onLoad, onSignOff, children }: BatchViewProps) {
  const step = nextStep(batch);
  const run = { check: onCheck, load: onLoad, "sign-off": onSignOff };
  const headingId = useId();
  const signedOff = batch.status === "signed-off" && batch.signedOffBy !== undefined && batch.signedOffAt !== undefined
    ? `Signed off by ${batch.signedOffBy.displayName} on ${formatDate(batch.signedOffAt)}` : undefined;
  return (
    <section aria-labelledby={headingId} data-testid="batch-page" className="band-cards page-stack">
      <HeaderCard
        name={batch.sourceName} typeWord="Import" icon="migration" headingId={headingId}
        facts={[
          { label: "Source", content: SOURCE_WORDS[batch.source] },
          { label: "Status", content: <StatusChip tone={STATUS_TONES[batch.status]} word={STATUS_WORDS[batch.status]} /> },
          { label: "Rows", content: batch.rowCount },
          { label: "Rows by outcome", content: countsWords(batch.counts) },
        ]}
        actions={step !== undefined && progress === undefined ? <PrimaryButton label={STEP_BUTTONS[step]} onClick={run[step]} /> : undefined}
      />
      {refusal !== undefined && <p role="alert">{migrationRefusalWords(refusal)}</p>}
      {progress !== undefined && (
        <Card title="Progress">
          <div className="card-stack">
            <progress aria-label={`${STEP_WORDS[progress.step]} rows`} value={progress.done} max={progress.done + progress.remaining} aria-valuenow={progress.done} />
            <p role="status">{STEP_WORDS[progress.step]} {progress.done} of {progress.done + progress.remaining}</p>
          </div>
        </Card>
      )}
      {(signedOff !== undefined || batch.discardedColumns.length > 0) && (
        <Card title="About this import">
          <ul className="line-list">
            {signedOff !== undefined && <li>{signedOff}</li>}
            {batch.discardedColumns.length > 0 && <li>Columns left out of this import: {batch.discardedColumns.join(", ")}</li>}
          </ul>
        </Card>
      )}
      {children}
    </section>
  );
}

type Rows = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; rows: MigrationRow[]; hasMore: boolean };
const newAction = () => ({ idempotencyKey: crypto.randomUUID() });
const errorWords = (error: unknown) => problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "save").lines.join(" ");

export function BatchPage({ batchId }: { batchId: string }) {
  const client = useMigrationClient();
  const register = useRegisterClient();
  const [batch, setBatch] = useState<MigrationBatch>();
  const [failed, setFailed] = useState<string>();
  const [progress, setProgress] = useState<StepShown>();
  const [refusal, setRefusal] = useState<string>();
  const [exceptions, setExceptions] = useState<Rows>({ state: "loading" });

  const load = useCallback(async () => {
    try {
      setBatch(await client.getBatch(batchId));
      setExceptions({ state: "ready", rows: (await client.listRows(batchId, "exceptions")).rows, hasMore: false });
      setFailed(undefined);
    } catch (error) {
      setFailed(errorWords(error));
    }
  }, [client, batchId]);
  useEffect(() => { void load(); }, [load]);

  async function runSteps(step: "check" | "load") {
    setRefusal(undefined);
    try {
      // The backend does a bounded number of rows a call; the screen calls again until nothing remains.
      for (;;) {
        const reply = await (step === "check" ? client.checkStep(newAction(), batchId) : client.loadStep(newAction(), batchId));
        setProgress({ step, done: reply.done, remaining: reply.remaining });
        if (reply.remaining === 0) break;
      }
    } catch (error) {
      setRefusal(refusalCodeOf(error));
      if (refusalCodeOf(error) === undefined) setFailed(errorWords(error));
    }
    setProgress(undefined);
    await load();
  }

  async function signOff() {
    if (batch === undefined) return;
    setRefusal(undefined);
    try {
      // The door answers with the id and the new version only (a WriteResult), so the batch is read again for who signed it off.
      await client.signOff(newAction(), batch);
      await load();
    } catch (error) {
      setRefusal(refusalCodeOf(error));
      if (refusalCodeOf(error) === undefined) setFailed(errorWords(error));
    }
  }

  async function act(rowId: string, body: RowAction) {
    const row = exceptions.state === "ready" ? exceptions.rows.find((one) => one.id === rowId) : undefined;
    if (row === undefined) return;
    await client.actOnRow(newAction(), batchId, row, body);
    await load();
  }

  // The pickers use F-014's stakeholder search, so they list only records the steward may open.
  async function searchHubRecords(kind: "organisation" | "person", keyword: string): Promise<FoundRecord[]> {
    const page = await register.searchStakeholders({ keyword, kind });
    return page.cards.map((card) => ({ id: card.id, name: card.displayName, personType: card.personType }));
  }

  if (failed !== undefined) return <ErrorState message={failed} onTryAgain={() => { void load(); }} />;
  if (batch === undefined) return <LoadingState />;
  const tabs: TabSpec[] = [
    { id: "exceptions", label: "Exceptions", panel: exceptions.state === "ready" ? <ExceptionActions rows={exceptions.rows} onAct={act} search={searchHubRecords} /> : <div className="panel-note"><LoadingState /></div> },
    { id: "all-rows", label: "All rows", panel: <BatchRowsTable client={client} batchId={batchId} /> },
    { id: "conflicts", label: "Conflict report", panel: <ConflictTable client={client} batchId={batchId} /> },
    { id: "reconciliation", label: "Reconciliation", panel: <ReconciliationTable client={client} batchId={batchId} /> },
  ];
  return (
    <BatchView batch={batch} progress={progress} refusal={refusal} onCheck={() => { void runSteps("check"); }} onLoad={() => { void runSteps("load"); }} onSignOff={() => { void signOff(); }}>
      <BandPanel area="Migration review" title="Rows of this import" icon="list">
        <Tabs label="Batch" tabs={tabs} registered={new Set()} />
      </BandPanel>
    </BatchView>
  );
}
