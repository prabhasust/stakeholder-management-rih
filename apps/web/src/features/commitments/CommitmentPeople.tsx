// The people of a commitment (F-021 FR-005, FR-006, FR-025; UI-02 S-3): who owns it, who is consulted and informed, and the
// people linked to it, each with the one role they have on this commitment (the role belongs to the link, never to the person).
// Only people the viewer may open are in the lists the backend sent, so none is drawn as "Hidden" (TB-W3). The buttons show
// only what `actions` allows; each door decides again.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Card } from "../../shared/theme-components/Card";
import { recordPathOf } from "../register/register-paths";
import type { CommitmentRecordView } from "./commitment-client";
import { dueDateWords } from "./commitment-display";
import { useCommitmentClient } from "./commitment-session";
import { sendInWords } from "./commitment-send";
import { AddPersonDialog } from "./AddPersonDialog";
import { ConsultedInformedDialog } from "./ConsultedInformedDialog";
import "../register/register.css";
import "./commitments.css";

export interface PeopleProps {
  commitment: CommitmentRecordView;
  /** The page as the change left it. */
  onSaved: (commitment: CommitmentRecordView, words?: string) => void;
  onReload: (words?: string) => void;
  /** Opens the owner dialog, which the page holds with the other dialogs. */
  onChangeOwner: () => void;
}

type LinkedPerson = CommitmentRecordView["people"][number];
const roleWords = (role: LinkedPerson["role"]) => (role.retired ? `${role.name} (no longer in use)` : role.name);
const NAMES = (list: readonly { displayName: string }[]) => (list.length === 0 ? "Nobody yet" : list.map((person) => person.displayName).join(", "));

export function CommitmentPeople({ commitment, onSaved, onReload, onChangeOwner }: PeopleProps) {
  const client = useCommitmentClient();
  const [dialog, setDialog] = useState<"names" | "link">();
  const [problem, setProblem] = useState<string>();
  const may = commitment.actions;
  const close = () => setDialog(undefined);

  async function endLink(link: LinkedPerson) {
    setProblem(undefined);
    const sent = await sendInWords(client, { method: "POST", path: `/${commitment.id}/people/${link.linkId}/end`, ifMatch: link.version }, "endCommitmentPersonLink");
    if (sent.ok) onSaved(sent.reply as CommitmentRecordView, "Link ended.");
    else if (sent.action === "reload") onReload();
    else setProblem(sent.lines.join(" "));
  }

  return (
    <>
      <Card title="People" testId="commitment-people-card">
        <dl className="commitment-people">
          <dt>Owner</dt>
          <dd>
            <span data-testid="commitment-owner">{commitment.owner.displayName}</span>
            {may.mayChangeOwner && <SecondaryButton label="Change owner" onClick={onChangeOwner} />}
          </dd>
          <dt>Consulted</dt>
          <dd data-testid="commitment-consulted-list">{NAMES(commitment.consulted)}</dd>
          <dt>Informed</dt>
          <dd data-testid="commitment-informed-list">{NAMES(commitment.informed)}</dd>
        </dl>
        {may.mayEdit && <div className="commitment-card-actions"><SecondaryButton label="Consulted and informed" onClick={() => setDialog("names")} /></div>}
      </Card>
      <Card title={`Linked people (${commitment.counts.people})`} testId="commitment-linked-card"
        aside={may.mayEdit ? <SecondaryButton label="Link a person" onClick={() => setDialog("link")} /> : undefined}>
        {problem !== undefined && <p role="alert" data-testid="link-problem">{problem}</p>}
        {commitment.people.length === 0 ? <p>None yet.</p> : (
          <ul className="commitment-linked">
            {commitment.people.map((link) => (
              <li key={link.linkId} data-testid="commitment-linked-person">
                <InAppLink path={recordPathOf("person", link.person.id)} previewOf={{ kind: "person", id: link.person.id }}>{link.person.displayName}</InAppLink>
                <span className="kind-chip">{roleWords(link.role)}</span>
                <span>{`Linked ${dueDateWords(link.linkDate)}`}</span>
                {may.mayEdit && <SecondaryButton label={`End link with ${link.person.displayName}`} onClick={() => { void endLink(link); }} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {dialog === "names" && (
        <ConsultedInformedDialog commitment={commitment} onClose={close} onReload={() => { close(); onReload(); }}
          onDone={(reply) => { close(); onSaved(reply as CommitmentRecordView, "Saved."); }} />
      )}
      {dialog === "link" && (
        <AddPersonDialog commitment={commitment} onClose={close} onReload={() => { close(); onReload(); }}
          onDone={(reply) => { close(); onSaved(reply as CommitmentRecordView, "Person linked."); }} />
      )}
    </>
  );
}
