// F-033 T066 (FR-017, FR-021, NFR-005; UI-05): the "Import from OneNote" dialog. It lists only the notebooks and sections the backend
// returned, as a checklist, and imports what is ticked one step at a time, sending the same choice with each cursor until there is
// none. It shows progress, and ends with how many pages were created, skipped and not imported, with the reason in words. A page's
// reference is never shown, and nothing about the choice is kept once the dialog closes.
import { useCallback, useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import "../../shared/components/primitives.css";
import { ONENOTE_WORDS } from "./migration-messages";
import type { ImportResult, NotebookChoice, OneNoteClient } from "./onenote-client";

type NotImportedReason = ImportResult["notImported"][number]["reason"];

interface Totals {
  created: number;
  skipped: number;
  notImported: Record<NotImportedReason, number>;
}

const NO_TOTALS: Totals = { created: 0, skipped: 0, notImported: { bad_data: 0, too_large: 0 } };

/** The words of a failed call. Not found and the rest read the same: the screen never says whether a notebook exists. */
const failureWords = (error: unknown): string => problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "save").lines.join(" ");

interface ImportOneNoteDialogProps {
  client: OneNoteClient;
  onClose: () => void;
  /** Called once after an import that made at least one item, so the inbox can read them. */
  onImported?: () => void;
}

function Summary({ totals }: { totals: Totals }) {
  const notImported = totals.notImported.bad_data + totals.notImported.too_large;
  return (
    <div data-testid="import-summary">
      <p>{`Created ${totals.created}`}</p>
      <p>{`Skipped (already imported) ${totals.skipped}`}</p>
      <p>{`Not imported ${notImported}`}</p>
      {notImported > 0 && (
        <ul>
          {(Object.keys(totals.notImported) as NotImportedReason[]).filter((reason) => totals.notImported[reason] > 0).map((reason) => (
            <li key={reason}>{`${ONENOTE_WORDS.notImported[reason]} (${totals.notImported[reason]})`}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ImportOneNoteDialog({ client, onClose, onImported }: ImportOneNoteDialogProps) {
  const headingId = useId();
  const [notebooks, setNotebooks] = useState<NotebookChoice[]>();
  const [problem, setProblem] = useState<string>();
  const [pickedNotebooks, setPickedNotebooks] = useState<string[]>([]);
  const [pickedSections, setPickedSections] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [createdSoFar, setCreatedSoFar] = useState(0);
  const [totals, setTotals] = useState<Totals>();

  const load = useCallback(() => {
    setProblem(undefined);
    setNotebooks(undefined);
    client.listNotebooks().then(setNotebooks, (error) => setProblem(failureWords(error)));
  }, [client]);
  useEffect(load, [load]);

  const toggle = (picked: string[], set: (next: string[]) => void, ref: string) =>
    set(picked.includes(ref) ? picked.filter((one) => one !== ref) : [...picked, ref]);

  async function start() {
    if (running) return;
    setRunning(true);
    setProblem(undefined);
    setCreatedSoFar(0);
    const choice = { notebooks: pickedNotebooks, sections: pickedSections };
    const done: Totals = { created: 0, skipped: 0, notImported: { ...NO_TOTALS.notImported } };
    try {
      let cursor: string | undefined;
      do {
        // Each step is a new action, so each has its own key.
        const result = await client.importPages({ idempotencyKey: crypto.randomUUID() }, cursor === undefined ? choice : { ...choice, cursor });
        done.created += result.created;
        done.skipped += result.skipped.length;
        for (const page of result.notImported) done.notImported[page.reason] += 1;
        setCreatedSoFar(done.created);
        cursor = result.next ?? undefined;
      } while (cursor !== undefined);
      setTotals(done);
      if (done.created > 0) onImported?.();
    } catch (error) {
      setProblem(failureWords(error));
    } finally {
      setRunning(false);
    }
  }

  const nothingTicked = pickedNotebooks.length === 0 && pickedSections.length === 0;
  return (
    <ModalCard labelledBy={headingId} testId="import-onenote-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">Import from OneNote</p>
      {problem !== undefined && <p role="alert">{problem}</p>}
      {totals !== undefined ? (
        <>
          <Summary totals={totals} />
          <button type="button" className="button-primary" onClick={onClose}>Close</button>
        </>
      ) : (
        <>
          {notebooks === undefined && problem === undefined && <p role="status">{ONENOTE_WORDS.loading}</p>}
          {notebooks === undefined && problem !== undefined && <button type="button" className="button-primary" onClick={load}>Try again</button>}
          {notebooks?.length === 0 && <p>{ONENOTE_WORDS.noNotebooks}</p>}
          {notebooks !== undefined && notebooks.length > 0 && (
            <ul aria-label="Your notebooks">
              {notebooks.map((notebook) => (
                <li key={notebook.notebookRef}>
                  <label>
                    <input type="checkbox" disabled={running} checked={pickedNotebooks.includes(notebook.notebookRef)} onChange={() => toggle(pickedNotebooks, setPickedNotebooks, notebook.notebookRef)} />
                    {notebook.name}
                  </label>
                  <ul>
                    {notebook.sections.map((section) => (
                      <li key={section.sectionRef}>
                        <label>
                          <input type="checkbox" disabled={running} checked={pickedSections.includes(section.sectionRef)} onChange={() => toggle(pickedSections, setPickedSections, section.sectionRef)} />
                          {section.name}
                        </label>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          {running && <p role="status">{`Imported ${createdSoFar} pages so far`}</p>}
          <div className="register-buttons">
            <button type="button" className="button-primary" disabled={nothingTicked || running} onClick={() => { void start(); }}>{running ? "Importing" : "Import"}</button>
            <SecondaryButton label="Cancel" onClick={onClose} disabled={running} />
          </div>
        </>
      )}
    </ModalCard>
  );
}
