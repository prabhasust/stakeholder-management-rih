// Changing a risk's owner, closing it and archiving it (F-023 FR-007, FR-009; UI-02). Close and archive ask first; the
// owner is chosen with F-014's picker. The backend decides again each time.
import { OwnerPicker } from "../register/OwnerPicker";
import type { RiskRecordView } from "./risk-client";
import { riskSaveMessage } from "./risk-messages";
import { RiskDialog } from "./RiskDialog";
import { useRiskWrite } from "./useRiskWrite";

export type RiskAction = "owner" | "close" | "archive";

interface RiskActionDialogProps {
  action: RiskAction;
  risk: RiskRecordView;
  onDone: (risk: RiskRecordView) => void;
  onClose: () => void;
  /** Reads the page again; the words, when given, are said on it. */
  onReload: (words?: string) => void;
}

function OwnerDialog({ risk, onDone, onClose, onReload }: Omit<RiskActionDialogProps, "action">) {
  const { attempt } = useRiskWrite();
  return (
    <OwnerPicker
      title="Change the owner of this risk"
      exclude={[risk.owner.id]}
      onClose={onClose}
      onChoose={async (hubUser) => {
        const outcome = await attempt({ method: "PUT", path: `/${risk.id}/owner`, body: { owner: hubUser }, ifMatch: risk.version });
        if (!outcome.failure) return onDone(outcome.value as RiskRecordView);
        const message = riskSaveMessage(outcome.failure, "changeRiskOwner");
        // The picker has no Reload of its own: a risk changed elsewhere is read again and the page says why.
        if (message.action === "reload") return onReload(message.lines.join(" "));
        // The picker shows what is returned and stays open.
        return message.lines;
      }}
    />
  );
}

const CONFIRMED = {
  close: { title: "Close this risk? It leaves the open risks and can't be escalated.", confirm: "Close risk", door: "closeRisk" },
  archive: { title: "Archive this risk? It leaves the register and can't be changed. Its history is kept.", confirm: "Archive", door: "archiveRisk" },
} as const;

export function RiskActionDialog({ action, risk, onDone, onClose, onReload }: RiskActionDialogProps) {
  if (action === "owner") return <OwnerDialog risk={risk} onDone={onDone} onClose={onClose} onReload={onReload} />;
  const { title, confirm, door } = CONFIRMED[action];
  return (
    <RiskDialog
      testId={`risk-${action}-dialog`} title={title} confirm={confirm} door={door} situation={{ escalated: risk.escalation !== null }}
      write={() => ({ method: "POST", path: `/${risk.id}/${action}`, ifMatch: risk.version })}
      onDone={(reply) => onDone(reply as RiskRecordView)}
      onClose={onClose} onReload={onReload}
    />
  );
}
