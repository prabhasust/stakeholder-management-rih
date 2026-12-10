// Changing who is consulted and who is informed (F-021 FR-006; UI-02 S-7; M-04): the two lists as they should now be, which
// replace the current ones. Naming someone gives them no access: a name the commitment's access does not allow is refused, and
// the refusal names the list, never the person.
import { useState } from "react";
import type { CommitmentRecordView } from "./commitment-client";
import { CommitmentDialog } from "./CommitmentDialog";
import { CommitmentNamesField, type NamedUser } from "./CommitmentNamesField";

interface ConsultedInformedDialogProps {
  commitment: Pick<CommitmentRecordView, "id" | "version" | "consulted" | "informed">;
  onDone: (reply: unknown) => void;
  onClose: () => void;
  onReload: () => void;
}

export function ConsultedInformedDialog({ commitment, onDone, onClose, onReload }: ConsultedInformedDialogProps) {
  const [consulted, setConsulted] = useState<NamedUser[]>(commitment.consulted);
  const [informed, setInformed] = useState<NamedUser[]>(commitment.informed);
  return (
    <CommitmentDialog
      testId="commitment-names-dialog" title="Consulted and informed" confirm="Save" door="changeConsultedAndInformed"
      write={() => ({
        method: "PUT", path: `/${commitment.id}/consulted-and-informed`, ifMatch: commitment.version,
        body: { consulted: consulted.map((person) => person.id), informed: informed.map((person) => person.id) },
      })}
      onDone={onDone} onClose={onClose} onReload={onReload}
    >
      <CommitmentNamesField label="Consulted" testId="commitment-consulted" names={consulted} onChange={setConsulted} />
      <CommitmentNamesField label="Informed" testId="commitment-informed" names={informed} onChange={setInformed} />
    </CommitmentDialog>
  );
}
