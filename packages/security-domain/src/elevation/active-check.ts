// The hub's check: does this person hold an active elevation now, and what does it open? (FR-001, FR-005, NFR-SEC-A05)
// It reads only the hub's own record of the steps and the hub's clock. It never asks the privileged access tool,
// so a tool that fails to remove access cannot keep an elevation alive past its approved end.
import type { ElevationRecordStore, ElevationRequestRecord, SensitivityLevel } from "../ports";
import { deriveElevationView, type ElevationView } from "./derive-view";

export interface ActiveElevationAnswer {
  active: boolean;
  /** The ring-fence scopes the active elevations open: the union when several overlap (P-05). Empty when not active. */
  scopes: string[];
  /** The sensitivity levels the active elevations open. Empty when not active. */
  levels: SensitivityLevel[];
}

const LEVEL_ORDER: readonly SensitivityLevel[] = ["general", "sensitive", "restricted"];

/** Every scope and level once, in a fixed order, so the same elevations always give the same answer. */
export function openedBy(
  requests: readonly Pick<ElevationRequestRecord, "scopesOpened" | "levelsOpened">[],
): { scopes: string[]; levels: SensitivityLevel[] } {
  const scopes = [...new Set(requests.flatMap((request) => request.scopesOpened))].sort();
  const opened = new Set(requests.flatMap((request) => request.levelsOpened));
  return { scopes, levels: LEVEL_ORDER.filter((level) => opened.has(level)) };
}

/** Approved, started, and not yet ended at `at`. The end is the earlier of the approved end and an early end. */
function isActiveAt(view: ElevationView, at: Date): boolean {
  if (view.outcome !== "approved" || view.actualStart === undefined) return false;
  const time = at.getTime();
  return time >= Date.parse(view.actualStart) && (view.actualEnd === undefined || time < Date.parse(view.actualEnd));
}

export async function hasActiveElevation(
  store: ElevationRecordStore,
  directoryId: string,
  at: Date,
): Promise<ActiveElevationAnswer> {
  const active: ElevationRequestRecord[] = [];
  for (const request of await store.listRequests()) {
    if (request.requesterId !== directoryId) continue;
    const view = deriveElevationView(request, await store.readSteps(request.requestId), at);
    if (isActiveAt(view, at)) active.push(request);
  }
  return { active: active.length > 0, ...openedBy(active) };
}
