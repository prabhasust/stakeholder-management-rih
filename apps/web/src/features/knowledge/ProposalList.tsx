// F-033 T087 (FR-024, FR-029, NFR-005; UI-08): the proposals of a session, grouped by kind. Each is marked "AI suggested" and shows the
// passage of the transcript it came from. Accept, Edit and Reject are shown only when the backend listed `decide-proposals` for this
// user (the participant). A value the user may not see is named "Hidden" and its text is never in the page. The backend decides again.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { StatusChip } from "../../shared/components/StatusChip";
import { Fact, FactList } from "../../shared/theme-components/FactList";
import { FormField } from "../../shared/theme-components/form-fields";
import type { ProposalDecision, SessionProposal } from "./knowledge-client";
import { failureWords, KIND_WORDS, KNOWLEDGE_WORDS } from "./knowledge-messages";

const KINDS = ["person", "interaction", "issue", "state-of-play"] as const;
const STATUS_WORDS: Record<SessionProposal["status"], string> = { open: "Open", accepted: "Accepted", edited: "Edited", rejected: "Rejected" };

/** "givenName" as "Given name". */
const labelOf = (name: string): string => {
  const words = name.replace(/([A-Z])/g, " $1").toLowerCase().trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const textOf = (value: SessionProposal["proposedValues"][string]): string => (Array.isArray(value) ? value.join(", ") : value === null ? "" : String(value));

interface ProposalListProps {
  proposals: readonly SessionProposal[];
  /** Whether the backend listed `decide-proposals` for this user. */
  canDecide: boolean;
  /** Sends one decision. It throws when the backend refuses. */
  onDecide: (proposal: SessionProposal, body: ProposalDecision) => Promise<void>;
}

function Values({ proposal }: { proposal: SessionProposal }) {
  return (
    <FactList>
      {Object.entries(proposal.proposedValues).map(([name, value]) => <Fact key={name} label={labelOf(name)}>{textOf(value)}</Fact>)}
      {proposal.maskedFields.map((name) => (
        <Fact key={name} label={name === "proposedValues" ? "Suggested details" : labelOf(name)}>{KNOWLEDGE_WORDS.hidden}</Fact>
      ))}
    </FactList>
  );
}

function EditForm({ proposal, onSave, onCancel }: { proposal: SessionProposal; onSave: (values: Record<string, string>) => void; onCancel: () => void }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(proposal.proposedValues).map(([name, value]) => [name, textOf(value)])));
  return (
    <div className="form-stack">
      {Object.keys(values).map((name) => (
        <FormField key={name} label={labelOf(name)} control={(control) => (
          <input {...control} className="form-control" value={values[name]} maxLength={4000} onChange={(event) => setValues({ ...values, [name]: event.target.value })} />
        )} />
      ))}
      <div className="record-cell-group">
        <button type="button" className="button-primary" onClick={() => onSave(values)}>Save and accept</button>
        <SecondaryButton label="Cancel" onClick={onCancel} />
      </div>
    </div>
  );
}

function ProposalCard({ proposal, canDecide, onDecide }: { proposal: SessionProposal; canDecide: boolean; onDecide: ProposalListProps["onDecide"] }) {
  const [editing, setEditing] = useState(false);
  const [refusal, setRefusal] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function decide(body: ProposalDecision) {
    setBusy(true);
    setRefusal(undefined);
    try {
      await onDecide(proposal, body);
      setEditing(false);
    } catch (error) {
      setRefusal(failureWords(error));
    } finally {
      setBusy(false);
    }
  }

  const open = proposal.status === "open";
  return (
    <li data-testid="proposal" className="card-stack">
      <span className="record-cell-group">
        <StatusChip tone="steady" word={KNOWLEDGE_WORDS.aiSuggested} />
        {!open && <StatusChip tone={proposal.status === "rejected" ? "cooling" : "good"} word={STATUS_WORDS[proposal.status]} />}
      </span>
      {editing ? <EditForm proposal={proposal} onCancel={() => setEditing(false)} onSave={(values) => { void decide({ decision: "edit", editedValues: values }); }} /> : <Values proposal={proposal} />}
      <blockquote className="knowledge-passage">{proposal.sourcePassage}</blockquote>
      {proposal.linkToName !== undefined && <p>Already in the hub: {proposal.linkToName}</p>}
      {canDecide && open && !editing && (
        <div className="record-cell-group">
          <button type="button" className="button-primary" disabled={busy} onClick={() => { void decide({ decision: "accept" }); }}>{KNOWLEDGE_WORDS.accept}</button>
          <SecondaryButton label={KNOWLEDGE_WORDS.edit} disabled={busy} onClick={() => setEditing(true)} />
          <SecondaryButton label={KNOWLEDGE_WORDS.reject} disabled={busy} onClick={() => { void decide({ decision: "reject" }); }} />
        </div>
      )}
      {refusal !== undefined && <p role="alert">{refusal}</p>}
    </li>
  );
}

export function ProposalList({ proposals, canDecide, onDecide }: ProposalListProps) {
  const headingPrefix = useId();
  if (proposals.length === 0) return <p>{KNOWLEDGE_WORDS.noProposals}</p>;
  return (
    <div data-testid="proposal-list" className="line-blocks">
      {KINDS.filter((kind) => proposals.some((proposal) => proposal.proposalKind === kind)).map((kind) => (
        <div key={kind} role="group" aria-labelledby={`${headingPrefix}-${kind}`}>
          <h3 id={`${headingPrefix}-${kind}`}>{KIND_WORDS[kind]}</h3>
          <ul className="plain-list line-blocks knowledge-proposals">
            {proposals.filter((proposal) => proposal.proposalKind === kind).map((proposal) => (
              <ProposalCard key={proposal.id} proposal={proposal} canDecide={canDecide} onDecide={onDecide} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
