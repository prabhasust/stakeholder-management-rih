// F-033 T054 (FR-011; UI-01, UI-02): the Migration review page. It reads the batches page by page, opens a batch, and starts an
// import. The paging keeps only the cursors of the pages already seen, in memory.
import { useCallback, useEffect, useState } from "react";
import { navigate } from "../../shared/shell/routing";
import { RecordsProblem } from "../../shared/records/records-client";
import { problemMessage } from "../../shared/records/problem-messages";
import { showingWords } from "../../shared/records/ListPager";
import { BatchList, type BatchListView } from "./BatchList";
import { ListExport } from "./ListExport";
import { StartImportDialog } from "./StartImportDialog";
import { useMigrationClient } from "./migration-session";

const PAGE_SIZE = 25;
export const batchPath = (batchId: string) => `/migration/${batchId}`;

export function BatchListPage() {
  const client = useMigrationClient();
  // cursors[n] is the cursor that opens page n + 1; page 1 has none.
  const [cursors, setCursors] = useState<Array<string | undefined>>([undefined]);
  const [view, setView] = useState<BatchListView>({ state: "loading" });
  const [starting, setStarting] = useState(false);
  const page = cursors.length;

  const read = useCallback(async () => {
    setView({ state: "loading" });
    try {
      const reply = await client.listBatches(cursors[cursors.length - 1]);
      setView({ state: "ready", batches: reply.batches, words: showingWords(page, PAGE_SIZE, reply.batches.length), hasPrevious: page > 1, hasNext: reply.nextCursor !== undefined });
      return reply.nextCursor;
    } catch (error) {
      setView({ state: "error", message: problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines.join(" ") });
      return undefined;
    }
  }, [client, cursors, page]);
  useEffect(() => { void read(); }, [read]);

  async function next() {
    const following = view.state === "ready" ? (await client.listBatches(cursors[cursors.length - 1])).nextCursor : undefined;
    if (following !== undefined) setCursors([...cursors, following]);
  }

  return (
    <>
      {/* CR-F033-04 B: the export is shown only to a user the backend lists `migration-batches` for (the data steward). */}
      <BatchList view={view} exportControl={<ListExport listId="migration-batches" />} onOpen={(id) => navigate(batchPath(id))} onStart={() => setStarting(true)} onTryAgain={() => { void read(); }}
        onPrevious={() => setCursors(cursors.slice(0, -1))} onNext={() => { void next(); }} />
      {starting && <StartImportDialog onClose={() => setStarting(false)} onStaged={(batch) => { setStarting(false); navigate(batchPath(batch.id)); }} />}
    </>
  );
}
