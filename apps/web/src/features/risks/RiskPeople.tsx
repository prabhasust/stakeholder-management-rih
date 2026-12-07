// The people linked to a risk (F-023 FR-008, FR-015; UI-02): each with the one role they have on this risk, and for
// someone who may change the risk, adding and removing a link. The role belongs to the link, never to the person.
import { useId, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Card } from "../../shared/theme-components/Card";
import { recordPathOf } from "../register/register-paths";
import { useRegisterClient } from "../register/register-session";
import { useRegisterRead } from "../register/useRegisterRead";
import type { LinkedPerson, RiskRecordView } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { useRiskClient } from "./risk-session";
import { RecordSearch, type FoundRecord } from "./RecordSearch";
import { RiskDialog } from "./RiskDialog";

export interface RiskListProps {
  risk: RiskRecordView;
  /** The page as the change left it. */
  onSaved: (risk: RiskRecordView) => void;
  onReload: () => void;
}

/** Which side of roles fits a person: external people have stakeholder roles, internal people client roles. */
const sideOf = (person: FoundRecord) => (person.personType === "internal" ? "client" : "stakeholder");

function AddPersonDialog({ risk, onSaved, onReload, onClose }: RiskListProps & { onClose: () => void }) {
  const register = useRegisterClient();
  const client = useRiskClient();
  const settings = useRegisterRead("risk-settings", () => client.getRiskSettings());
  const [person, setPerson] = useState<FoundRecord>();
  const [role, setRole] = useState("");
  const roleId = useId();
  const allRoles = settings.state.status === "ready" ? settings.state.value.roles : [];
  const roles = person === undefined ? [] : allRoles.filter((each) => !each.retired && each.side === sideOf(person));
  const chosenRole = allRoles.find((each) => each.id === role);

  async function findPeople(keyword: string): Promise<FoundRecord[]> {
    const page = await register.searchStakeholders({ keyword, kind: "person" });
    return page.cards.map((card) => ({ id: card.id, name: card.displayName, personType: card.personType }));
  }

  return (
    <RiskDialog
      testId="risk-add-person-dialog" title="Add a person to this risk" confirm="Add person" door="addRiskPersonLink"
      // A refused role is "wrong side" only if it really is; otherwise it has been retired since the list was read.
      situation={{ wrongSide: person && chosenRole && chosenRole.side !== sideOf(person) ? sideOf(person) : undefined }}
      ready={person !== undefined && role !== ""}
      write={() => ({ method: "POST", path: `/${risk.id}/people`, body: { person: person!.id, role } })}
      onDone={(reply) => { onClose(); onSaved(reply as RiskRecordView); }}
      onClose={onClose} onReload={() => { onClose(); onReload(); }}
    >
      <RecordSearch label="Search people" search={findPeople} chosen={person} onChoose={(found) => { setPerson(found); setRole(""); }} />
      {person !== undefined && (
        <div className="risk-field">
          <label htmlFor={roleId}>Role on this risk</label>
          <select id={roleId} value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="">Choose a role</option>
            {roles.map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
          </select>
        </div>
      )}
    </RiskDialog>
  );
}

const roleWords = (role: LinkedPerson["role"]) => (role.retired ? `${role.name} (no longer in use)` : role.name);

export function RiskPeople({ risk, onSaved, onReload }: RiskListProps) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<LinkedPerson>();
  const mayLink = risk.riskActions.mayLink;
  return (
    <Card title={`People (${risk.counts.people})`} testId="risk-people-card"
      aside={mayLink ? <SecondaryButton label="Add person" onClick={() => setAdding(true)} /> : undefined}>
      {risk.people.length === 0 ? <p className="risk-text">{RISK_WORDS.noneYet}</p> : (
        <ul className="risk-list">
          {risk.people.map((link) => (
            <li key={link.linkId}>
              <span className="risk-entry">
                <InAppLink path={recordPathOf("person", link.person.id)}>{link.person.displayName}</InAppLink>
                <span>{roleWords(link.role)}</span>
              </span>
              {mayLink && (
                <button type="button" className="button-secondary" aria-label={`Remove ${link.person.displayName}`} onClick={() => setRemoving(link)}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {adding && <AddPersonDialog risk={risk} onSaved={onSaved} onReload={onReload} onClose={() => setAdding(false)} />}
      {removing && (
        <RiskDialog
          testId="risk-remove-person-dialog" title={`Remove ${removing.person.displayName} from this risk?`} confirm="Remove" door="endRiskPersonLink"
          write={() => ({ method: "POST", path: `/${risk.id}/people/${removing.linkId}/end`, ifMatch: removing.version })}
          onDone={(reply) => { setRemoving(undefined); onSaved(reply as RiskRecordView); }}
          onClose={() => setRemoving(undefined)} onReload={() => { setRemoving(undefined); onReload(); }}
        />
      )}
    </Card>
  );
}
