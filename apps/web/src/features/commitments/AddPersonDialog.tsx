// Linking a person to a commitment (F-021 FR-025; UI-02 S-3): search the people the user may open, choose one, then a role of
// the person's side (the shared `PersonRolePicker`). The role belongs to this link, never to the person. The door decides
// again: a refused role is told in the screen's words (M-18), and a person who is hidden or unknown is one message.
import { useState } from "react";
import type { FoundRecord } from "../risks/RecordSearch";
import type { CommitmentRecordView } from "./commitment-client";
import { CommitmentDialog } from "./CommitmentDialog";
import { PersonRolePicker } from "./PersonRolePicker";

interface AddPersonDialogProps {
  commitment: Pick<CommitmentRecordView, "id">;
  onDone: (reply: unknown) => void;
  onClose: () => void;
  onReload: () => void;
}

export function AddPersonDialog({ commitment, onDone, onClose, onReload }: AddPersonDialogProps) {
  const [person, setPerson] = useState<FoundRecord>();
  const [role, setRole] = useState("");
  return (
    <CommitmentDialog
      testId="commitment-add-person-dialog" title="Link a person" confirm="Link person" door="addCommitmentPersonLink"
      // Only roles of the person's side are offered, so a refusal of the person means the person cannot be found.
      check={() => (person === undefined ? "Choose a person." : role === "" ? "Choose a role." : undefined)}
      write={() => ({ method: "POST", path: `/${commitment.id}/people`, body: { person: person!.id, role } })}
      onDone={onDone} onClose={onClose} onReload={onReload}
    >
      <PersonRolePicker person={person} role={role} onPerson={setPerson} onRole={(roleId) => setRole(roleId)} />
    </CommitmentDialog>
  );
}
