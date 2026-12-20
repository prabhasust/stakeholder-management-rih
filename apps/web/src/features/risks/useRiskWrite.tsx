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

/** What one attempt came to: the door's reply, or why it failed. */
export type RiskWriteOutcome = { value: unknown; failure?: undefined } | { failure: RiskWriteFailure };

export interface RiskWriteState {
  saving: boolean;
  failure: RiskWriteFailure | undefined;
  /** Sends the change; the reply, or undefined when it failed (`failure` then says why). */
  send: (write: RiskWrite) => Promise<unknown>;
  /** The same, for a caller that needs the reason in the same step rather than on the next render. */
  attempt: (write: RiskWrite) => Promise<RiskWriteOutcome>;
}

export function useRiskWrite(): RiskWriteState {
  const client = useRiskClient();
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<RiskWriteFailure | undefined>(undefined);
  const action = useRef<{ change: string; key: string } | undefined>(undefined);

  async function attempt(write: RiskWrite): Promise<RiskWriteOutcome> {
    const change = JSON.stringify(write);
    if (action.current?.change !== change) action.current = { change, key: crypto.randomUUID() };
    setSaving(true);
    setFailure(undefined);
    try {
      const reply = await client.sendWrite(action.current.key, write);
      action.current = undefined;
      return { value: reply };
    } catch (problem) {
      const reason: RiskWriteFailure = problem instanceof RecordsProblem ? { kind: problem.kind, field: problem.field } : { kind: "unavailable" };
      setFailure(reason);
      return { failure: reason };
    } finally {
      setSaving(false);
    }
  }

  async function send(write: RiskWrite): Promise<unknown> {
    const outcome = await attempt(write);
    return outcome.failure ? undefined : outcome.value;
  }

  return { saving, failure, send, attempt };
}
