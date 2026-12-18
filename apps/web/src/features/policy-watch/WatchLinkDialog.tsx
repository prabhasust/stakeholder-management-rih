// F-045 T065 (FR-008, UI-F045-04, UI-F045-08; screen W4 `watch-link-dialog`): linking a person or an issue to a watch item by hand, on the
// F-022 `LinkDialog` pattern. The search lists only records the hub lets the user open (its search doors decide). A person needs one
// role; an issue needs none. The words never repeat what was typed.
import { useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { RecordSearch, type FoundRecord } from "../risks/RecordSearch";
import type { PolicyWatchClient, WatchItemView } from "./policy-watch-client";
import { WATCH_WORDS } from "./policy-watch-messages";
import { stakeholderRoles, type RoleChoice, type WatchLookups } from "./watch-lookups";
import { useWatchWrite } from "./useWatchWrite";
import "../register/register.css";

interface LinkDialogProps {
  client: PolicyWatchClient;
  lookups: WatchLookups;
  itemId: string;
  onSaved: (item: WatchItemView) => void;
  onClose: () => void;
}

type Kind = "person" | "issue";

export function WatchLinkDialog({ client, lookups, itemId, onSaved, onClose }: LinkDialogProps) {
  const write = useWatchWrite();
  const roleFieldId = useId();
  const headingId = useId();
  const [kind, setKind] = useState<Kind>("person");
  const [target, setTarget] = useState<FoundRecord>();
  const [roles, setRoles] = useState<RoleChoice[]>([]);
  const [role, setRole] = useState("");
  const [unsent, setUnsent] = useState<string>();

  useEffect(() => { void lookups.roles().then(setRoles).catch(() => setRoles([])); }, [lookups]);

  function choose(next: Kind) {
    setKind(next);
    setTarget(undefined);
    setRole("");
    setUnsent(undefined);
    write.clear();
  }

  async function link() {
    if (target === undefined) { setUnsent(WATCH_WORDS.chooseTarget); return; }
    if (kind === "person" && role === "") { setUnsent(WATCH_WORDS.chooseRole); return; }
    setUnsent(undefined);
    const body = kind === "person" ? { person: target.id, role } : { issue: target.id };
    const saved = await write.send(`link:${itemId}:${kind}:${target.id}:${role}`, (key) => client.linkItem(key, itemId, body));
    if (saved !== undefined) onSaved(saved);
  }

  const words = unsent ?? write.problem;
  return (
    <ModalCard labelledBy={headingId} testId="watch-link-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">{WATCH_WORDS.linkHeading}</p>
      <div role="radiogroup" aria-label="What to link" className="register-buttons">
        <label><input type="radio" name="watch-link-kind" checked={kind === "person"} onChange={() => choose("person")} /> {WATCH_WORDS.linkAPerson}</label>
        <label><input type="radio" name="watch-link-kind" checked={kind === "issue"} onChange={() => choose("issue")} /> {WATCH_WORDS.linkAnIssue}</label>
      </div>
      <RecordSearch key={kind} label={kind === "person" ? "Search people" : "Search issues"}
        search={kind === "person" ? lookups.findPeople : lookups.findIssues} chosen={target} onChoose={(found) => { setTarget(found); setRole(""); }} />
      {kind === "person" && target !== undefined && (
        <div className="risk-field">
          <label htmlFor={roleFieldId}>{WATCH_WORDS.roleLabel}</label>
          <select id={roleFieldId} value={role} onChange={(event) => { setRole(event.target.value); setUnsent(undefined); }}>
            <option value="">{WATCH_WORDS.chooseRoleOption}</option>
            {stakeholderRoles(roles).map((each) => <option key={each.id} value={each.id}>{each.name}</option>)}
          </select>
        </div>
      )}
      {words !== undefined && <div role="alert" data-testid="save-problem"><p className="register-line">{words}</p></div>}
      <div className="register-buttons">
        <button type="button" className="button-primary" disabled={write.saving} onClick={() => { void link(); }}>
          {write.saving ? WATCH_WORDS.saving : WATCH_WORDS.link}
        </button>
        <SecondaryButton label={WATCH_WORDS.cancel} onClick={onClose} disabled={write.saving} />
      </div>
    </ModalCard>
  );
}
