// PR feedback 1 item 1 (FR-006, SC-004, threat D-02): the move's budget ends right after a DELETE that SharePoint
// applied but never answered. The file is then only in `_srih-move`, so the failure must say so: an `IncompleteMove`
// held unreachable, with `remove_old_item` in its journal, so a repeat with that journal promotes the copy instead of
// answering `bad_data`. The Graph calls are stand-ins here because the mock cannot end a budget between two tries.
import { describe, expect, it } from "vitest";
import { makeFailure, type DocumentStoreFailure } from "../../connectors/document-store/failure";
import type { FolderDirectory } from "../../connectors/document-store/folder-directory";
import type { GraphDriveItem, GraphOperations } from "../../connectors/document-store/graph-operations";
import { moveAcrossScopes } from "../../connectors/document-store/move-across-scopes";
import type { FolderRef, IncompleteMove } from "../../connectors/document-store/port";

const HUB_ID = "8a4e2f61-0c3b-4d7e-9f10-2b5c6d7e8f90";
const FROM = { driveId: "drive-network", itemId: "sim-old-item" };
const TARGET: FolderRef = { scope: "retail-facing", sensitivity: "sensitive", driveId: "drive-retail-facing", folderItemId: "folder-retail-sensitive" };
const fileItem = (id: string): GraphDriveItem => ({ id, name: `${HUB_ID}--notes.txt`, file: { mimeType: "text/plain" } } as GraphDriveItem);

describe("a move whose budget ends after a DELETE that was applied but not answered", () => {
  it("is held unreachable, with remove_old_item in the journal, never a bare bad_data", async () => {
    let oldItemRemoved = false;
    const calls = {
      listChildren: async () => ({ items: [fileItem("sim-staged-copy")] }),
      getItem: async () => {
        if (oldItemRemoved) throw makeFailure("not_found");
        return fileItem(FROM.itemId);
      },
      // SharePoint applies the DELETE, but its answer comes after the attempt limit.
      deleteItem: async () => {
        oldItemRemoved = true;
        throw makeFailure("timeout");
      },
    } as unknown as GraphOperations;
    const directory = { stagingOf: async () => ({ id: "staging-retail-sensitive" }) } as unknown as FolderDirectory;

    let thrown: DocumentStoreFailure | undefined;
    try {
      await moveAcrossScopes({
        steps: calls, reads: calls, directory,
        applyLabel: async () => undefined,
        // Less time left than the first 500 ms wait: the remove step gets no second try.
        budget: { deadline: Date.now() + 100, firstWaitMilliseconds: 500 },
        copyPollMilliseconds: 2_000,
      }, {
        hubDocumentId: HUB_ID, from: FROM, fromName: `${HUB_ID}--notes.txt`, targetFolder: TARGET,
        journal: { hubDocumentId: HUB_ID, from: FROM, targetFolder: TARGET, stepsCompleted: ["copy", "apply_label"] },
      });
    } catch (error) {
      thrown = error as DocumentStoreFailure;
    }

    const incompleteMove = (thrown?.details as { incompleteMove?: IncompleteMove } | undefined)?.incompleteMove;
    expect(thrown?.category).toBe("timeout");
    expect(incompleteMove?.holdState).toBe("held_unreachable");
    expect(incompleteMove?.failedStep).toBe("promote");
    expect(incompleteMove?.journal.stepsCompleted).toEqual(["copy", "apply_label", "remove_old_item"]);
    expect(incompleteMove?.stagedCopy).toEqual({ driveId: TARGET.driveId, itemId: "sim-staged-copy" });
  });
});
