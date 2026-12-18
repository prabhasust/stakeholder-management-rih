// F-031 T068 (FR-002, UI-06): the "Choose a steward" dialog. It lists the hub users the backend says may be steward of this record (the
// candidates door judges each one's own access), and **Save steward** sends the choice as one PUT on the version the list read (If-Match).
// A refusal is shown inside the dialog and the dialog stays open; Cancel changes nothing.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { dataQualityMessage, DATA_QUALITY_WORDS } from "../../shared/data-quality/data-quality-words";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { useSave } from "../../shared/records/useSave";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { DataQualityItem, HubUserRef } from "./data-quality-client";
import { useDataQualityClient } from "./data-quality-client-hooks";
import "../../shared/components/primitives.css";

interface Props {
  item: DataQualityItem;
  onClose: () => void;
  /** Called once the steward is saved, so the list is read again. */
  onSaved: () => void;
}

export function StewardDialog({ item, onClose, onSaved }: Props) {
  const client = useDataQualityClient();
  const { state, save } = useSave();
  const headingId = useId();
  const [candidates, setCandidates] = useState<readonly HubUserRef[] | undefined>(undefined);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const [refusal, setRefusal] = useState<readonly string[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    client.listCandidates(item.recordType, item.id).then(
      (read) => { if (current) setCandidates(read.candidates); },
      (error: unknown) => {
        if (!current) return;
        setCandidates([]);
        setRefusal(problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines);
      },
    );
    return () => { current = false; };
  }, [client, item.recordType, item.id]);

  async function saveSteward() {
    if (chosen === undefined) return;
    const results = await save([{
      id: "assignSteward", label: "Assign steward", value: `${item.version}:${chosen}`,
      send: async (idempotencyKey) => { await client.assignSteward(item.recordType, item.id, chosen, item.version, idempotencyKey); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") setRefusal(dataQualityMessage({ kind: failed.kind, field: failed.field, detail: failed.detail }).lines);
    else if (results !== undefined) { onClose(); onSaved(); }
  }

  return (
    <ModalCard labelledBy={headingId} testId="steward-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">{DATA_QUALITY_WORDS.chooseSteward}</p>
      {refusal && <div role="alert" data-testid="steward-problem">{refusal.map((line) => <p key={line}>{line}</p>)}</div>}
      {candidates === undefined && <p>Loading</p>}
      {candidates !== undefined && candidates.length === 0 && refusal === undefined && <p>No one can be steward of this record yet.</p>}
      <div role="radiogroup" aria-labelledby={headingId}>
        {candidates?.map((person) => (
          <label key={person.id} className="data-quality-candidate">
            <input type="radio" name="steward" value={person.id} checked={chosen === person.id} onChange={() => setChosen(person.id)} />
            {person.displayName}
          </label>
        ))}
      </div>
      <div className="register-buttons">
        <button type="button" className="button-primary" onClick={() => { void saveSteward(); }} disabled={state.saving || chosen === undefined}>
          {state.saving ? "Saving" : "Save steward"}
        </button>
        <SecondaryButton label="Cancel" onClick={onClose} disabled={state.saving} />
      </div>
    </ModalCard>
  );
}
