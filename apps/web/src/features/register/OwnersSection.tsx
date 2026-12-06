// A stakeholder's owners (F-014 FR-012, FR-014, FR-015; UI-02, UI-05): the primary owner, or "No primary owner" in
// words, the secondary owners, and "Earlier owners" with when each started and ended. An internal person has no
// owners: its page shows "Responsible person" instead (FR-014), which the person page draws.
// The actions show only as the page's `registerActions` allows, and the door decides again when one is used:
// - "Change primary owner" (`mayChangePrimaryOwner`): the picker, then one change on the stakeholder's version;
// - "Add secondary owner" and each secondary's "End" (`mayChangeSecondaryOwners`).
// Each is one user action through F-013's `useSave` (one Idempotency-Key, reused by its retries). On success the page
// is read again; a refusal is shown in the words of UI-07.
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDate } from "../../shared/format/date-time";
import { useSave } from "../../shared/records/useSave";
import { OwnerPicker } from "./OwnerPicker";
import type { OwnerAssignment, OwnersSection as Owners } from "./register-client";
import { REGISTER_WORDS, registerSaveMessage, type RegisterWriteDoor } from "./register-messages";
import { useRegisterClient } from "./register-session";

const periodWords = (assignment: OwnerAssignment) =>
  `from ${formatDate(assignment.start)}${assignment.end === null ? "" : ` to ${formatDate(assignment.end)}`}`;

/** What the owners section may do, from the page's `registerActions`, and how to read the page again after. */
export interface OwnerActions {
  kind: "person" | "organisation";
  id: string;
  /** The stakeholder's version, sent as If-Match on a primary-owner change. */
  version: string;
  mayChangePrimaryOwner: boolean;
  mayChangeSecondaryOwners: boolean;
  onChanged: () => void;
}

/**
 * The owner actions of a record page, from its `registerActions`, or none when the page cannot be read again after a
 * change. An archived record is not changed, as its Edit is not offered (ASSUMPTION, recorded in implementation-notes).
 */
export function ownerActionsOf(
  kind: "person" | "organisation",
  view: { id: string; version: string; archived: boolean; registerActions: { mayChangePrimaryOwner: boolean; mayChangeSecondaryOwners: boolean } },
  onChanged: (() => void) | undefined,
): OwnerActions | undefined {
  if (onChanged === undefined || view.archived) return undefined;
  const { mayChangePrimaryOwner, mayChangeSecondaryOwners } = view.registerActions;
  return { kind, id: view.id, version: view.version, mayChangePrimaryOwner, mayChangeSecondaryOwners, onChanged };
}

type Picking = "primary" | "secondary" | undefined;

export function OwnersSection({ owners, actions }: { owners: Owners; actions?: OwnerActions }) {
  const client = useRegisterClient();
  const { state, save } = useSave();
  const [picking, setPicking] = useState<Picking>(undefined);
  const [refusal, setRefusal] = useState<readonly string[] | undefined>(undefined);
  const path = actions === undefined ? "" : `/${actions.kind === "person" ? "people" : "organisations"}/${actions.id}`;
  const currentOwners = [owners.primary?.user.id, ...owners.secondary.map((assignment) => assignment.user.id)].filter((id): id is string => id !== undefined);

  /** Sends one owner change; resolves with the refusal's words, or nothing when it was saved and the page reloads. */
  async function change(door: RegisterWriteDoor, label: string, write: { method: "PUT" | "POST"; path: string; body?: unknown; ifMatch?: string }) {
    const results = await save([{
      id: door, label, value: JSON.stringify(write),
      send: async (idempotencyKey) => { await client.sendWrite({ idempotencyKey }, { ...write, body: write.body }); },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      return registerSaveMessage({ kind: failed.kind, field: failed.field }, door, { endsPrimaryOwner: false }).lines;
    }
    if (results !== undefined) {
      setPicking(undefined);
      actions?.onChanged();
    }
    return undefined;
  }

  const choosePrimary = (user: string) =>
    change("changePrimaryOwner", "Primary owner", { method: "PUT", path: `${path}/primary-owner`, body: { user }, ifMatch: actions?.version });
  const chooseSecondary = (user: string) =>
    change("addSecondaryOwner", "Secondary owner", { method: "POST", path: `${path}/secondary-owners`, body: { user } });
  async function end(assignment: OwnerAssignment) {
    setRefusal(await change("endSecondaryOwner", "End secondary owner", {
      method: "POST", path: `${path}/secondary-owners/${assignment.assignmentId}/end`, ifMatch: assignment.version,
    }));
  }

  return (
    <section data-testid="owners">
      <h3>Owners</h3>
      <p data-testid="primary-owner">
        Primary owner: {owners.primary === null ? REGISTER_WORDS.noPrimaryOwner : owners.primary.user.displayName}
      </p>
      {owners.secondary.length > 0 && (
        <>
          <h4>Secondary owners</h4>
          <ul data-testid="secondary-owners">
            {owners.secondary.map((assignment) => (
              <li key={assignment.assignmentId} style={{ display: "flex", gap: "var(--space-1)", alignItems: "center", flexWrap: "wrap" }}>
                {assignment.user.displayName}
                {actions?.mayChangeSecondaryOwners && (
                  <SecondaryButton label={`End ${assignment.user.displayName}`} onClick={() => { void end(assignment); }} disabled={state.saving} />
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {owners.ended.length > 0 && (
        <>
          <h4>Earlier owners</h4>
          <ul data-testid="earlier-owners">
            {owners.ended.map((assignment) => (
              <li key={assignment.assignmentId}>{assignment.user.displayName}, {periodWords(assignment)}</li>
            ))}
          </ul>
        </>
      )}
      {refusal && (
        <div role="alert" data-testid="owner-problem">
          {refusal.map((line) => <p key={line} style={{ margin: 0 }}>{line}</p>)}
        </div>
      )}
      {actions !== undefined && picking === undefined && (
        <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
          {actions.mayChangePrimaryOwner && <SecondaryButton label="Change primary owner" onClick={() => { setRefusal(undefined); setPicking("primary"); }} />}
          {actions.mayChangeSecondaryOwners && <SecondaryButton label="Add secondary owner" onClick={() => { setRefusal(undefined); setPicking("secondary"); }} />}
        </div>
      )}
      {actions !== undefined && picking !== undefined && (
        <OwnerPicker
          title={picking === "primary" ? "Change primary owner" : "Add secondary owner"}
          onChoose={picking === "primary" ? choosePrimary : chooseSecondary}
          onClose={() => setPicking(undefined)}
          exclude={currentOwners}
        />
      )}
    </section>
  );
}
