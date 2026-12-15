// F-024 T093 (UI-06; FR-018): handing a document to another responsible person, with F-014's hub-user picker. The
// backend decides whether the chosen person may hold the document (M-17 when they may not); while a refusal is shown
// the picker stays open with the choice kept, and the earlier person stays responsible.
import { OwnerPicker } from "../register/OwnerPicker";
import { documentPath, type DocumentPageView } from "./document-client";
import { useDocumentClient } from "./document-session";
import { writeProblemWords } from "./document-write-words";

/**
 * @param view the document page as it was read; its version goes in If-Match
 * @param onDone the document was handed over: the page reads it again
 */
export function HandOverDialog({ view, onDone, onClose }: { view: DocumentPageView; onDone: () => void; onClose: () => void }) {
  const client = useDocumentClient();
  async function handOver(hubUser: string): Promise<readonly string[] | void> {
    try {
      await client.sendWrite(crypto.randomUUID(), {
        method: "PUT", path: `${documentPath(view.driveId, view.itemId)}/responsible-person`, body: { responsiblePerson: hubUser }, ifMatch: view.version,
      });
      onDone();
      return undefined;
    } catch (problem) {
      // The picker shows these words and stays open.
      return [writeProblemWords(problem)];
    }
  }
  return <OwnerPicker title="Hand over this document" exclude={[view.highlights.responsiblePerson.id]} onChoose={handOver} onClose={onClose} />;
}
