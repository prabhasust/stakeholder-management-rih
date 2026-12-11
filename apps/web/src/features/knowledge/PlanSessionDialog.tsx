// F-033 T087 (FR-027, NFR-005; UI-07): the dialog that plans a session. A title, the participant (found by the search the page was
// given, so only people the facilitator may open are listed), the planned date, a team and a sensitivity. Planning sends no
// invitation and changes no calendar. The backend decides who may plan, which team and level, and whether the participant exists.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";
import "../../shared/components/primitives.css";
import type { KnowledgeClient, SessionCreate } from "./knowledge-client";
import { failureWords } from "./knowledge-messages";

const TEAMS = [{ value: "network", label: "Network" }, { value: "retail-facing", label: "Retail-facing" }];
const SENSITIVITIES = [{ value: "general", label: "General" }, { value: "sensitive", label: "Sensitive" }, { value: "restricted", label: "Restricted" }];

/** The people who can be the participant: a hub user, found by name. The id is the hub user's, never a person record's. */
export type SearchParticipants = (keyword: string) => Promise<FoundRecord[]>;

interface PlanSessionDialogProps {
  client: KnowledgeClient;
  searchParticipants: SearchParticipants;
  onClose: () => void;
  onPlanned: (sessionId: string) => void;
}

export function PlanSessionDialog({ client, searchParticipants, onClose, onPlanned }: PlanSessionDialogProps) {
  const headingId = useId();
  const titleId = useId();
  const dateId = useId();
  const teamId = useId();
  const levelId = useId();
  const [title, setTitle] = useState("");
  const [participant, setParticipant] = useState<FoundRecord>();
  const [date, setDate] = useState("");
  const [team, setTeam] = useState("network");
  const [sensitivity, setSensitivity] = useState("general");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  const ready = title.trim() !== "" && participant !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(date);

  async function plan() {
    if (!ready || saving) return;
    setSaving(true);
    setProblem(undefined);
    try {
      const body: SessionCreate = { title: title.trim(), participant: participant.id, date, scope: team as SessionCreate["scope"], sensitivity: sensitivity as SessionCreate["sensitivity"] };
      onPlanned((await client.createSession({ idempotencyKey: crypto.randomUUID() }, body)).id);
    } catch (error) {
      setProblem(failureWords(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="plan-session-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">Plan a session</p>
      <label htmlFor={titleId}>Title</label>
      <input id={titleId} value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
      <RecordSearch label="Participant" search={searchParticipants} chosen={participant} onChoose={setParticipant} />
      <label htmlFor={dateId}>Planned date</label>
      <input id={dateId} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      <label htmlFor={teamId}>Team</label>
      <select id={teamId} value={team} onChange={(event) => setTeam(event.target.value)}>{TEAMS.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select>
      <label htmlFor={levelId}>Sensitivity</label>
      <select id={levelId} value={sensitivity} onChange={(event) => setSensitivity(event.target.value)}>{SENSITIVITIES.map((choice) => <option key={choice.value} value={choice.value}>{choice.label}</option>)}</select>
      {problem !== undefined && <p role="alert">{problem}</p>}
      <div className="register-buttons">
        <button type="button" className="button-primary" disabled={!ready || saving} onClick={() => { void plan(); }}>{saving ? "Planning" : "Plan the session"}</button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={saving} />
      </div>
    </ModalCard>
  );
}
