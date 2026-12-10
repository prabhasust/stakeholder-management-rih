// One create of a person or an organisation from its form (F-014 UI-04; FR-006, FR-008, FR-010, FR-027, A-04):
// 1 the duplicate check first. Matches open the duplicate warning and nothing is saved yet. A check that could not run
//   (503, or any failure) says so in words, and the next Save of the same values saves without asking again;
// 2 then one create call through F-013's `useSave`: one Idempotency-Key for the user action, reused by its retries,
//   so a create the hub could not confirm is never made twice (FR-010);
// 3 on success, the new record's page opens.
// The form does its own required check before calling `submit`.
import { useRef, useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";
import { navigate } from "../../shared/shell/routing";
import { useSave } from "../../shared/records/useSave";
import type { DuplicateCheckRequest, DuplicateMatch } from "./register-client";
import type { RegisterProblem } from "./register-messages";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";

export interface CreateRecord {
  /** True while the duplicate check or the create runs: Save reads "Saving" and is disabled. */
  busy: boolean;
  /** The matches of the last check, while the warning is open. */
  matches: readonly DuplicateMatch[] | undefined;
  /** The last check could not run: the form says so and Save stays available. */
  checkUnavailable: boolean;
  /** The refusal of the last create, if it failed. */
  failure: RegisterProblem | undefined;
  submit: (body: object, check: DuplicateCheckRequest) => Promise<void>;
  saveAnyway: () => Promise<void>;
  closeWarning: () => void;
}

/** @param onCreated what to do with the new record's id; without it the record's page opens */
export function useCreateRecord(kind: "person" | "organisation", onCreated?: (id: string) => void): CreateRecord {
  const client = useRegisterClient();
  const { state, save } = useSave();
  const [checking, setChecking] = useState(false);
  const [matches, setMatches] = useState<readonly DuplicateMatch[] | undefined>(undefined);
  const [checkUnavailable, setCheckUnavailable] = useState(false);
  // The body the warning is open for (Save anyway sends it), and the body whose check could not run.
  const pending = useRef<object | undefined>(undefined);
  const uncheckedBody = useRef<string | undefined>(undefined);

  async function create(body: object): Promise<void> {
    let createdId: string | undefined;
    await save([{
      id: "create",
      label: kind === "person" ? "Person" : "Organisation",
      // The same values sent again after a failure reuse the action's key (F-013 FR-024).
      value: JSON.stringify(body),
      send: async (idempotencyKey) => {
        const created = await client.sendWrite({ idempotencyKey }, { method: "POST", path: kind === "person" ? "/people" : "/organisations", body });
        createdId = (created as { id?: string }).id;
      },
    }]);
    if (createdId === undefined) return;
    if (onCreated) onCreated(createdId);
    else navigate(recordPathOf(kind, createdId));
  }

  async function submit(body: object, check: DuplicateCheckRequest): Promise<void> {
    setMatches(undefined);
    const text = JSON.stringify(body);
    // The user was told the check could not run; Save again with the same values saves (A-04).
    if (checkUnavailable && uncheckedBody.current === text) return create(body);
    setChecking(true);
    let found: readonly DuplicateMatch[];
    try {
      found = (await client.checkDuplicates(check)).matches;
    } catch (error) {
      // Signed out is the session's to handle (the client has told it); nothing is saved. Every other failure means
      // "could not check", never "no duplicates".
      if (error instanceof RecordsProblem && error.kind === "not_signed_in") return;
      setCheckUnavailable(true);
      uncheckedBody.current = text;
      return;
    } finally {
      setChecking(false);
    }
    setCheckUnavailable(false);
    if (found.length > 0) {
      pending.current = body;
      setMatches(found);
      return;
    }
    return create(body);
  }

  async function saveAnyway(): Promise<void> {
    const body = pending.current;
    setMatches(undefined);
    if (body !== undefined) await create(body);
  }

  const failed = state.results.find((entry) => entry.result.state === "failed")?.result;
  return {
    busy: checking || state.saving,
    matches,
    checkUnavailable,
    failure: failed?.state === "failed" ? { kind: failed.kind, field: failed.field } : undefined,
    submit,
    saveAnyway,
    closeWarning: () => setMatches(undefined),
  };
}
