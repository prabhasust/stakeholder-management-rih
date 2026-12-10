// Removing a commitment (F-021 FR-011; UI-02 S-3): an S&E lead soft deletes, a data steward archives. The page offers only the
// kind the user's role allows (`actions`), and the door decides again. Nothing is deleted for good: Restore brings it back.
import type { CommitmentRecordView } from "./commitment-client";
import { CommitmentDialog } from "./CommitmentDialog";

interface RemoveDialogProps {
  commitment: Pick<CommitmentRecordView, "id" | "version" | "title">;
  kind: "soft-deleted" | "archived";
  onDone: (reply: unknown) => void;
  onClose: () => void;
  onReload: () => void;
}

const WORDS = {
  "soft-deleted": { title: "Soft delete this commitment", confirm: "Soft delete", line: "It leaves every list and can be restored by an S&E lead." },
  archived: { title: "Archive this commitment", confirm: "Archive", line: "It leaves every list and can be restored by a data steward." },
} as const;

export function RemoveDialog({ commitment, kind, onDone, onClose, onReload }: RemoveDialogProps) {
  return (
    <CommitmentDialog
      testId="commitment-remove-dialog" title={WORDS[kind].title} confirm={WORDS[kind].confirm} door="removeCommitment"
      write={() => ({ method: "POST", path: `/${commitment.id}/remove`, body: { removal: kind }, ifMatch: commitment.version })}
      onDone={onDone} onClose={onClose} onReload={onReload}
    >
      <p className="register-line">{`${commitment.title}. ${WORDS[kind].line}`}</p>
    </CommitmentDialog>
  );
}
