// The removed commitments (F-021 FR-011; UI-02 S-6): the commitments the user may restore, newest removal first. A user the rule
// lets restore none is shown an empty list, never a refusal that hints at what was removed. "Restore" reads the commitment's
// version, then sends the restore; the hub decides again, so a restore it refuses changes nothing and says so.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { RecordsProblem } from "../../shared/records/records-client";
import { EmptyState } from "../../shared/shell/EmptyState";
import { Page } from "../../shared/theme-components/Page";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { commitmentSaveMessage, commitmentSuccessWords } from "./commitment-messages";
import { COMMITMENTS_PATH } from "./commitment-paths";
import { useCommitmentClient } from "./commitment-session";
import "../register/register.css";
import "./commitments.css";

const REMOVAL_WORDS = { archived: "Archived", "soft-deleted": "Deleted" } as const;
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-AU", { timeZone: "Australia/Sydney" });

export function RemovedCommitmentsPage() {
  const client = useCommitmentClient();
  const [reloads, setReloads] = useState(0);
  const [outcome, setOutcome] = useState<string>();
  const [busy, setBusy] = useState(false);
  const read = useRegisterRead(`commitments-removed:${reloads}`, () => client.listRemovedCommitments({}));

  async function restore(id: string) {
    setOutcome(undefined);
    setBusy(true);
    try {
      const page = await client.getCommitment(id);
      await client.sendWrite(crypto.randomUUID(), { method: "POST", path: `/${id}/restore`, ifMatch: page.version });
      setOutcome(commitmentSuccessWords({ outcome: "restored" }));
    } catch (problem) {
      const failure = problem instanceof RecordsProblem ? { kind: problem.kind, field: problem.field } : { kind: "unavailable" as const };
      setOutcome(commitmentSaveMessage(failure, "restoreCommitment").lines.join(" "));
    } finally {
      setBusy(false);
      setReloads((count) => count + 1);
    }
  }

  return (
    <section data-testid="removed-commitments-page" aria-label="Removed commitments">
      <Page description="Commitments that were archived or deleted. Restore one to bring it back.">
        <InAppLink path={COMMITMENTS_PATH}>Back to commitments</InAppLink>
        {outcome !== undefined && <p role="status" data-testid="removed-outcome">{outcome}</p>}
        <ReadStateView state={read.state} tryAgain={read.tryAgain}>
          {(page) => page.items.length === 0
            ? <EmptyState text="No removed commitments." action={null} />
            : (
              <table className="list-table" aria-label="Removed commitments">
                <thead><tr><th scope="col">Commitment</th><th scope="col">Was</th><th scope="col">Removed on</th><th scope="col"><span className="visually-hidden">Restore</span></th></tr></thead>
                <tbody>
                  {page.items.map((item) => (
                    <tr key={item.id} data-testid="removed-row">
                      <td>{item.title}</td>
                      <td>{REMOVAL_WORDS[item.removal]}</td>
                      <td>{dayOf(item.removedOn)}</td>
                      <td>
                        <button type="button" className="button-secondary" disabled={busy} onClick={() => { void restore(item.id); }}>
                          Restore<span className="visually-hidden">{` ${item.title}`}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </ReadStateView>
      </Page>
    </section>
  );
}
