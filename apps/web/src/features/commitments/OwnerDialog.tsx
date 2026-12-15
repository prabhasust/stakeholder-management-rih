// Changing a commitment's owner (F-021 FR-005; UI-02 S-7; M-03): F-014's owner picker, whose refusal words are the screen's own.
// The picker names who can own a commitment and says nothing of whether a person exists.
import { OwnerPicker } from "../register/OwnerPicker";
import type { CommitmentRecordView } from "./commitment-client";
import { sendInWords } from "./commitment-send";
import { useCommitmentClient } from "./commitment-session";

interface OwnerDialogProps {
  commitment: Pick<CommitmentRecordView, "id" | "version" | "owner">;
  onDone: (reply: unknown) => void;
  onClose: () => void;
  onReload: () => void;
}

export function OwnerDialog({ commitment, onDone, onClose, onReload }: OwnerDialogProps) {
  const client = useCommitmentClient();
  return (
    <OwnerPicker
      title="Change owner"
      exclude={[commitment.owner.id]}
      onClose={onClose}
      onChoose={async (hubUser) => {
        const sent = await sendInWords(client, { method: "PUT", path: `/${commitment.id}/owner`, body: { owner: hubUser }, ifMatch: commitment.version }, "changeCommitmentOwner");
        if (sent.ok) {
          onDone(sent.reply);
          return undefined;
        }
        // A commitment someone else changed is shown as it now stands.
        if (sent.action === "reload") onReload();
        return sent.lines;
      }}
    />
  );
}
