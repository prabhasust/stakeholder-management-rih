// One change sent to a commitment door (F-021 FR-001, FR-034; F-013 FR-024): one Idempotency-Key for the user's action,
// reused when the same change is sent again, so a change the hub could not confirm is never made twice.
import { useRef, useState } from "react";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import type { CommitmentWrite } from "./commitment-client";
import { useCommitmentClient } from "./commitment-session";

export interface CommitmentWriteFailure {
  kind: ProblemKind;
  field?: string;
}

export interface CommitmentWriteState {
  saving: boolean;
  failure: CommitmentWriteFailure | undefined;
  /** Sends the change; the reply, or undefined when it failed (`failure` then says why). */
  send: (write: CommitmentWrite) => Promise<unknown>;
}

export function useCommitmentWrite(): CommitmentWriteState {
  const client = useCommitmentClient();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<CommitmentWriteFailure | undefined>(undefined);
  const action = useRef<{ change: string; key: string } | undefined>(undefined);

  async function send(write: CommitmentWrite): Promise<unknown> {
    const change = JSON.stringify(write);
    if (action.current?.change !== change) action.current = { change, key: crypto.randomUUID() };
    setSaving(true);
    setFailure(undefined);
    try {
      const reply = await client.sendWrite(action.current.key, write);
      action.current = undefined;
      return reply;
    } catch (problem) {
      setFailure(problem instanceof RecordsProblem ? { kind: problem.kind, field: problem.field } : { kind: "unavailable" });
      return undefined;
    } finally {
      setSaving(false);
    }
  }

  return { saving, failure, send };
}
