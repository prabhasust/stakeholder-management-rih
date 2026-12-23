// F-033 T054 (FR-011, NFR-005; UI-01): the batch list of Migration review. Source, file, status, counts by outcome and who
// started it, in the order the backend gave, and only the batches it returned. Start an import is always offered: the backend
// refuses anyone who is not a data steward, and this screen is the steward's.
import type { ReactNode } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { StatusChip } from "../../shared/components/StatusChip";
import { ListPager } from "../../shared/records/ListPager";
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { Page } from "../../shared/theme-components/Page";
import { NameCell, RecordTable } from "../../shared/theme-components/RecordTable";
import type { MigrationBatch } from "./migration-client";
import { countsWords, MIGRATION_WORDS, SOURCE_WORDS, STATUS_TONES, STATUS_WORDS } from "./migration-messages";

export type BatchListView =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; batches: readonly MigrationBatch[]; words: string; hasPrevious: boolean; hasNext: boolean };

interface BatchListProps {
  view: BatchListView;
  onOpen: (batchId: string) => void;
  onStart: () => void;
  onTryAgain: () => void;
  onPrevious: () => void;
  onNext: () => void;
  exportControl?: ReactNode;
}

const HEADINGS = ["File", "Source", "Status", "Rows by outcome", "Started by"];

function BatchTable({ batches, onOpen }: { batches: readonly MigrationBatch[]; onOpen: (batchId: string) => void }) {
  return (
    <RecordTable label="Migration batches, newest first" headings={HEADINGS}>
      {batches.map((batch) => (
        <tr key={batch.id} data-testid="batch-row">
          <NameCell icon="migration"><button type="button" className="record-name-button" onClick={() => onOpen(batch.id)}>{batch.sourceName}</button></NameCell>
          <td>{SOURCE_WORDS[batch.source]}</td>
          <td><StatusChip tone={STATUS_TONES[batch.status]} word={STATUS_WORDS[batch.status]} /></td>
          <td>{countsWords(batch.counts)}</td>
          <td>{batch.startedBy.displayName}</td>
        </tr>
      ))}
    </RecordTable>
  );
}

/** @param exportControl the Export to Excel button, given only by the page (it draws nothing for a user who may not export) */
export function BatchList({ view, onOpen, onStart, onTryAgain, onPrevious, onNext, exportControl }: BatchListProps) {
  return (
    <section aria-label="Migration review" data-testid="batch-list">
      <Page description="Files brought into the hub, and what is left to decide before each is loaded." actions={<>{exportControl}<PrimaryButton label="Start an import" onClick={onStart} /></>}>
        <BandPanel area="Migration review" title="Imports" icon="migration">
          {view.state === "loading" && <div className="panel-note"><LoadingState /></div>}
          {view.state === "error" && <div className="panel-note"><ErrorState message={view.message} onTryAgain={onTryAgain} /></div>}
          {view.state === "ready" && view.batches.length === 0 && <div className="panel-note"><EmptyNote icon="migration" text={MIGRATION_WORDS.noBatches} /></div>}
          {view.state === "ready" && view.batches.length > 0 && <BatchTable batches={view.batches} onOpen={onOpen} />}
        </BandPanel>
        {view.state === "ready" && view.batches.length > 0 && (
          <ListPager words={view.words} hasPrevious={view.hasPrevious} hasNext={view.hasNext} onPrevious={onPrevious} onNext={onNext} />
        )}
      </Page>
    </section>
  );
}
