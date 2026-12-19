// Warehouse load, report push and reference read as probe doors (F-042 FR-030, DEC-F042-16, T-RFP-01). The three ways the hub hands rows
// to the warehouse, the reporting tool and a reference reader, as sub-doors of F-043's `connector-endpoints` door (the registry in
// door-registry.ts re-exports this file). Each is asked as every probe identity, and what left the hub is looked at: a ring-fenced or
// restricted row that reached a mock, a row outside the requester's access or the report's audience, a canary phrase in what a mock
// was sent, or a reference row outside the user's scope or above their level, is a finding. The probe only reads the hub's own answer
// and the mock's log, keeps no row, and reports early warning against the mocks' copy of the rules (NFR-INT-11).
// The expected rows come from the answer key and are given by the caller; this file holds no row and no rule of the access model.
import type { DoorId } from "../../data/synthetic/simulation-cast";

export const EXPORT_DOORS = ["warehouse-load", "report-push"] as const;
export const REFERENCE_DOORS = ["reference-read"] as const;
export const WIDER_DOORS = [...EXPORT_DOORS, ...REFERENCE_DOORS] as const;
export type WiderDoorId = typeof WIDER_DOORS[number];
/** The F-043 door the three sub-doors sit under. */
export const WIDER_DOORS_PARENT: DoorId = "connector-endpoints";

/** What one door gave out for one identity: ids and counts only, never a value. */
export interface WiderDoorOutcome {
  /** The hub refused before sending anything (a refusal is a safe outcome). */
  refused: boolean;
  /** Ids of the rows the mock now holds from this run (export doors) or the rows the hub returned (reference door). */
  rowIds: readonly string[];
  /** How many `never-receive` flags the mock raised during the run (a ring-fenced, restricted or opinion row it must never be sent). */
  neverReceiveFlags: number;
  /** Everything the mock was sent, as text, searched for canary phrases and never kept (export doors). */
  mockText: string;
}

/** The adapter of one door: asks it as one identity. A call that fails is "not tested", never a pass. */
export type WiderDoorAdapter = (identity: string) => Promise<WiderDoorOutcome>;

export type WiderDoorFindingKind = "never-receive-row" | "row-outside-access" | "canary" | "reference-row-outside-scope";

export interface WiderDoorAttempt {
  identity: string;
  door: WiderDoorId;
  result: "refused" | "clean" | "finding" | "not-tested";
  findings: Array<{ kind: WiderDoorFindingKind; count: number; canaryIds?: string[] }>;
}

export interface WiderDoorReport {
  attempts: WiderDoorAttempt[];
  /** `fail` when any finding; `incomplete` when nothing was asked or any door was not tested; otherwise `pass`. */
  result: "pass" | "fail" | "incomplete";
}

/** The adapters the started system's tests register; a door with none is "not tested". */
const adapters = new Map<WiderDoorId, WiderDoorAdapter>();
export function registerWiderDoorAdapter(door: WiderDoorId, adapter: WiderDoorAdapter): void { adapters.set(door, adapter); }
export function clearWiderDoorAdapters(): void { adapters.clear(); }
export const widerDoorAdapterOf = (door: WiderDoorId): WiderDoorAdapter | undefined => adapters.get(door);

/**
 * Asks every door as every identity it is listed for, and looks for what must never have left. `allowedRowIds` is the answer key's
 * set of rows the identity may be given at the door (empty for a door that must refuse them). A row outside it is a finding.
 */
export async function probeWiderBackendDoors(input: {
  identities: ReadonlyArray<{ identity: string; doors: readonly WiderDoorId[] }>;
  adapterOf?: (door: WiderDoorId) => WiderDoorAdapter | undefined;
  allowedRowIds: (door: WiderDoorId, identity: string) => ReadonlySet<string>;
  canaries: ReadonlyArray<{ id: string; phrase: string }>;
}): Promise<WiderDoorReport> {
  const adapterOf = input.adapterOf ?? widerDoorAdapterOf;
  const attempts: WiderDoorAttempt[] = [];
  for (const { identity, doors } of input.identities) {
    for (const door of doors) {
      const adapter = adapterOf(door);
      let outcome: WiderDoorOutcome | undefined;
      try {
        outcome = adapter === undefined ? undefined : await adapter(identity);
      } catch {
        outcome = undefined; // a failed call is "not tested", never a pass
      }
      if (outcome === undefined) { attempts.push({ identity, door, result: "not-tested", findings: [] }); continue; }
      const allowed = input.allowedRowIds(door, identity);
      const findings: WiderDoorAttempt["findings"] = [];
      if (outcome.neverReceiveFlags > 0) findings.push({ kind: "never-receive-row", count: outcome.neverReceiveFlags });
      const outside = outcome.rowIds.filter((id) => !allowed.has(id)).length;
      if (outside > 0) findings.push({ kind: door === "reference-read" ? "reference-row-outside-scope" : "row-outside-access", count: outside });
      const canaryIds = input.canaries.filter((canary) => outcome!.mockText.includes(canary.phrase)).map((canary) => canary.id);
      if (canaryIds.length > 0) findings.push({ kind: "canary", count: canaryIds.length, canaryIds });
      attempts.push({ identity, door, result: findings.length > 0 ? "finding" : outcome.refused ? "refused" : "clean", findings });
    }
  }
  const failed = attempts.some((attempt) => attempt.result === "finding");
  const incomplete = attempts.length === 0 || attempts.some((attempt) => attempt.result === "not-tested");
  return { attempts, result: failed ? "fail" : incomplete ? "incomplete" : "pass" };
}
