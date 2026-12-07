// One change sent to a risk door (F-023 FR-024; F-013 FR-024): one Idempotency-Key for the user's action, reused when
// the same change is sent again, so a change the hub could not confirm is never made twice.
import { useRef, useState } from "react";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import type { RiskWrite } from "./risk-client";
import { useRiskClient } from "./risk-session";

export interface RiskWriteFailure {
  kind: ProblemKind;
  field?: string;
}

export interface RiskWriteState {
  saving: boolean;
  failure: RiskWriteFailure | undefined;
  /** Sends the change; the reply, or undefined when it failed (`failure` then says why). */
  send: (write: RiskWrite) => Promise<unknown>;
}

export function useRiskWrite(): RiskWriteState {
  const client = useRiskClient();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<RiskWriteFailure | undefined>(undefined);
  const action = useRef<{ change: string; key: string } | undefined>(undefined);

  async function send(write: RiskWrite): Promise<unknown> {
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
