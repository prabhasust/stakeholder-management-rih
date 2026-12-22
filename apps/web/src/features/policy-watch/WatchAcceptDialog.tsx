// F-045 T065 (FR-007, UI-F045-02, UI-F045-03, UI-F045-08; screen W3 `watch-accept-person`): accepting one suggested person. The role belongs to the
// link, never to the person (decision D2), so the dialog asks for exactly one active Stakeholder-side role before it sends anything.
// A refusal is said in plain words under the choice, which stays so the user can try again.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { PolicyWatchClient, WatchItemView } from "./policy-watch-client";
import { WATCH_WORDS } from "./policy-watch-messages";
import { stakeholderRoles, type RoleChoice, type WatchLookups } from "./watch-lookups";
import { useWatchWrite } from "./useWatchWrite";
import "../register/register.css";

interface AcceptDialogProps {
  client: PolicyWatchClient;
  lookups: WatchLookups;
  itemId: string;
  person: { personId: string; fullName: string };
  onSaved: (item: WatchItemView) => void;
  onClose: () => void;
}

export function WatchAcceptDialog({ client, lookups, itemId, person, onSaved, onClose }: AcceptDialogProps) {
  const write = useWatchWrite();
  const roleFieldId = useId();
  const headingId = useId();
  const [roles, setRoles] = useState<RoleChoice[]>([]);
  const [role, setRole] = useState("");
  const [unsent, setUnsent] = useState<string>();

  useEffect(() => { void lookups.roles().then(setRoles).catch(() => setRoles([])); }, [lookups]);

  async function accept() {
    if (role === "") { setUnsent(WATCH_WORDS.chooseRole); return; }
    setUnsent(undefined);
    const saved = await write.send(`accept:${itemId}:${person.personId}:${role}`,
      (key) => client.decideSuggestion(key, itemId, { targetKind: "person", targetId: person.personId, outcome: "accept", role }));
    if (saved !== undefined) onSaved(saved);
  }

  const words = unsent ?? write.problem;
  return (
    <ModalCard labelledBy={headingId} testId="watch-accept-person" onClose={onClose}>
      <p id={headingId} className="register-panel-title">{WATCH_WORDS.acceptHeading}</p>
      <p>{person.fullName}</p>
      <div className="risk-field">
        <label htmlFor={roleFieldId}>{WATCH_WORDS.roleLabel}</label>
        <select id={roleFieldId} value={role} onChange={(event) => { setRole(event.target.value); setUnsent(undefined); }} aria-invalid={unsent !== undefined}>
          <option value="">{WATCH_WORDS.chooseRoleOption}</option>
          {stakeholderRoles(roles).map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
        </select>
      </div>
      {words !== undefined && <div role="alert" data-testid="save-problem"><p className="register-line">{words}</p></div>}
      <div className="register-buttons">
        <button type="button" className="button-primary" disabled={write.saving} onClick={() => { void accept(); }}>
          {write.saving ? WATCH_WORDS.saving : WATCH_WORDS.link}
        </button>
        <SecondaryButton label={WATCH_WORDS.cancel} onClick={onClose} disabled={write.saving} />
      </div>
    </ModalCard>
  );
}
