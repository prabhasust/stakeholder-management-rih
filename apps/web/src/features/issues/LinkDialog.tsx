// The dialog that links one person to an issue with the one role they play there (F-022 FR-002, FR-004; UI-02). The role belongs
// to the link, never to the person (decision D2). A link without a role is refused here, before it is sent, with plain words.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { libraryProblemMessage, LIBRARY_WORDS } from "../message-library/library-messages";
import { useLibraryWrite } from "../message-library/useLibraryWrite";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";
import { useRegisterClient } from "../register/register-session";
import { useRegisterRead } from "../register/useRegisterRead";
import type { IssueView } from "./issues-types";
import { useIssuesClient } from "./issues-session";
import "../register/register.css";

/** Which side of roles fits a person: external people have stakeholder roles, internal people client roles. */
const sideOf = (person: FoundRecord) => (person.personType === "internal" ? "client" : "stakeholder");

export function LinkDialog({ issue, onSaved, onClose }: { issue: IssueView; onSaved: (issue: IssueView) => void; onClose: () => void }) {
  const issues = useIssuesClient();
  const register = useRegisterClient();
  const write = useLibraryWrite();
  const roleId = useId();
  const headingId = useId();
  const [person, setPerson] = useState<FoundRecord>();
  const [role, setRole] = useState("");
  const [unsent, setUnsent] = useState<string>();
  const roles = useRegisterRead("issue-roles", async () => (await register.listReferenceValues("role", {})).values);
  const fitting = roles.state.status === "ready" && person !== undefined
    ? roles.state.value.filter((each) => each.active && each.side === sideOf(person)) : [];

  async function findPeople(keyword: string): Promise<FoundRecord[]> {
    const page = await register.searchStakeholders({ keyword, kind: "person" });
    return page.cards.map((card) => ({ id: card.id, name: card.displayName, personType: card.personType }));
  }

  async function link() {
    if (person === undefined) { setUnsent("Choose a person."); return; }
    if (role === "") { setUnsent(LIBRARY_WORDS.chooseRole); return; }
    setUnsent(undefined);
    const saved = await write.send(`link:${issue.id}:${person.id}:${role}`, (key) => issues.linkToIssue(key, issue.id, { person: person.id, role }));
    if (saved !== undefined) onSaved(saved);
  }

  const refusal = write.problem && libraryProblemMessage(write.problem);
  const lines = unsent !== undefined ? [unsent] : refusal?.lines ?? [];
  return (
    <ModalCard labelledBy={headingId} testId="issue-link-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">Link a person to this issue</p>
      <RecordSearch label="Search people" search={findPeople} chosen={person} onChoose={(found) => { setPerson(found); setRole(""); }} />
      {person !== undefined && (
        <div className="risk-field">
          <label htmlFor={roleId}>Role on this issue</label>
          <select id={roleId} value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="">Choose a role</option>
            {fitting.map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
          </select>
        </div>
      )}
      {lines.length > 0 && <div role="alert" data-testid="save-problem">{lines.map((line) => <p key={line} className="register-line">{line}</p>)}</div>}
      <div className="register-buttons">
        {refusal?.action === "reload"
          ? <button type="button" className="button-primary" onClick={() => window.location.reload()}>Reload</button>
          : <button type="button" className="button-primary" disabled={write.saving} onClick={() => { void link(); }}>{write.saving ? "Saving" : "Link person"}</button>}
        <SecondaryButton label="Cancel" onClick={onClose} disabled={write.saving} />
      </div>
    </ModalCard>
  );
}
