// F-033 T054 (FR-011, NFR-005; UI-01): the batch list of Migration review. Source, file, status, counts by outcome and who
// started it, in the order the backend gave, and only the batches it returned. Start an import is always offered: the backend
// refuses anyone who is not a data steward, and this screen is the steward's.
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { StatusChip } from "../../shared/components/StatusChip";
import { ListPager } from "../../shared/records/ListPager";
import { TableScroll } from "./TableScroll";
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
}

function BatchTable({ batches, onOpen }: { batches: readonly MigrationBatch[]; onOpen: (batchId: string) => void }) {
  return (
    <TableScroll label="Migration batches">
    <table>
      <caption className="visually-hidden">Migration batches, newest first</caption>
      <thead>
        <tr>
          <th scope="col">Source</th><th scope="col">File</th><th scope="col">Status</th>
          <th scope="col">Rows by outcome</th><th scope="col">Started by</th>
        </tr>
      </thead>
      <tbody>
        {batches.map((batch) => (
          <tr key={batch.id} data-testid="batch-row">
            <td>{SOURCE_WORDS[batch.source]}</td>
            <th scope="row"><button type="button" className="button-secondary" onClick={() => onOpen(batch.id)}>{batch.sourceName}</button></th>
            <td><StatusChip tone={STATUS_TONES[batch.status]} word={STATUS_WORDS[batch.status]} /></td>
            <td>{countsWords(batch.counts)}</td>
            <td>{batch.startedBy.displayName}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </TableScroll>
  );
}

export function BatchList({ view, onOpen, onStart, onTryAgain, onPrevious, onNext }: BatchListProps) {
  return (
    <section aria-labelledby="batch-list-heading" data-testid="batch-list">
      <h2 id="batch-list-heading">Migration review</h2>
      <PrimaryButton label="Start an import" onClick={onStart} />
      {view.state === "loading" && <LoadingState />}
      {view.state === "error" && <ErrorState message={view.message} onTryAgain={onTryAgain} />}
      {view.state === "ready" && view.batches.length === 0 && <p>{MIGRATION_WORDS.noBatches}</p>}
      {view.state === "ready" && view.batches.length > 0 && (
        <>
          <BatchTable batches={view.batches} onOpen={onOpen} />
          <ListPager words={view.words} hasPrevious={view.hasPrevious} hasNext={view.hasNext} onPrevious={onPrevious} onNext={onNext} />
        </>
      )}
    </section>
  );
}
