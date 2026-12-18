// F-031 (T054, T055; FR-009, FR-029): what the directory status tests share. The pack's planned directory changes (leaver, mover,
// rejoiner, and the others) are played into the identity mock's own run with the run's mock-control credential, one step at a time,
// exactly the steps the scenario engine's identity intake applies for a planned change (mocks/identity/identity-engine-intake.ts).
// The engine makes a run of its own, apart from the run this system's hub reads, so the steps are sent to the hub's run directly.
// Test-only: nothing under services/, mocks/ or apps/ imports it.
import { readFileSync } from "node:fs";
import { sendRequest } from "../helpers/identity-mock-harness";
import type { StartedSystem } from "../helpers/started-system";

export interface PlannedStep { change: string; directoryObjectId: string; groupId?: string }
export interface PlannedChange { changeId: string; changeKind: string; directoryObjectId: string; steps: PlannedStep[] }

const CHANGES_PATH = "data/synthetic/seeds/sys-001-changes.json";

/** One change of the pack's planned changes (the file the engine's intake plays from). */
export function plannedChange(changeId: string): PlannedChange {
  const file = JSON.parse(readFileSync(CHANGES_PATH, "utf8")) as { changes: PlannedChange[] };
  const found = file.changes.find((change) => change.changeId === changeId);
  if (found === undefined) throw new Error(`The pack plans no change ${changeId}.`);
  return found;
}

/** Plays every step of a planned change into the identity mock's default run. */
export async function playChange(system: StartedSystem, change: PlannedChange): Promise<void> {
  for (const step of change.steps) {
    const reply = await sendRequest(system.certificate, `${system.addresses["identity-mock"]}/runs/default/directory-changes`, {
      method: "POST",
      headers: { authorization: `Bearer ${system.controlCredential}`, "content-type": "application/json" },
      body: JSON.stringify(step),
    });
    if (reply.status !== 200) throw new Error(`The identity mock refused a step of ${change.changeId}: ${reply.status}.`);
  }
}

type Columns = Record<string, unknown>;

/** The stored row of a hub user's internal person (read around the doors), or undefined when it has none. */
export function internalPersonRowOf(system: StartedSystem, hubUser: string): { id: string; columns: Columns } | undefined {
  const row = system.records.readRows("contacts").find((candidate) => candidate.srih_persontype === "internal" && candidate._srih_hubuser_value === hubUser);
  return row === undefined ? undefined : { id: String(row.contactid), columns: { ...row } };
}

/** A stored row without the columns that move with every change (version, ETag and modified date). */
export const withoutVersion = (columns: Columns): Columns =>
  Object.fromEntries(Object.entries(columns).filter(([name]) => !/version|etag|modified/i.test(name)));

/** Runs the check until it holds or the time is up (the pick-up does not wait for its listeners). */
export async function eventually<T>(read: () => T | undefined, label: string, milliseconds = 15_000): Promise<T> {
  const stop = Date.now() + milliseconds;
  for (;;) {
    const found = read();
    if (found !== undefined) return found;
    if (Date.now() > stop) throw new Error(`Not seen in time: ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
