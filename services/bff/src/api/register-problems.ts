// F-014 (data-model §5; FR-011, FR-012, FR-015, FR-019, FR-025, FR-026): the register's refusal reasons and the F-006
// problem each is answered with. A reason is for tests and logs only; the reply carries the problem type and, for a
// 400, the field at fault, never the reason or a value. F-014 adds no problem type. A store failure is answered as
// F-013's read doors answer it (record-door-problems.ts), so every door answers alike.
import { problemOfFailure, type DoorProblem, type DoorShape } from "./record-door-problems";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";

export type { DoorProblem };

export type RegisterRefusal =
  | "directory_owned"
  | "primary_owner_by_scope_only"
  | "owner_cannot_open"
  | "organisation_not_found"
  | "primary_owner_required"
  | "would_make_own_ancestor"
  | "retired_value"
  | "confirm_not_allowed"
  | "archive_not_allowed";

/** The problem for each refusal. `field` is filled by the door where the table says "field named". */
const REFUSAL_PROBLEMS: Record<RegisterRefusal, DoorProblem> = {
  directory_owned: { kind: "not_allowed" },
  primary_owner_by_scope_only: { kind: "not_allowed" },
  owner_cannot_open: { kind: "bad_request", field: "owner" },
  organisation_not_found: { kind: "bad_request", field: "organisation" },
  primary_owner_required: { kind: "bad_request", field: "owner" },
  would_make_own_ancestor: { kind: "bad_request", field: "parentOrganisation" },
  retired_value: { kind: "bad_request" },
  confirm_not_allowed: { kind: "not_allowed" },
  archive_not_allowed: { kind: "not_allowed" },
};

/** The problem for a refusal; `field` replaces the default field (a parent organisation, a retired value's field). */
export function problemOfRefusal(reason: RegisterRefusal, field?: string): DoorProblem {
  const problem = REFUSAL_PROBLEMS[reason];
  return field === undefined ? { ...problem } : { ...problem, field };
}

/** The problem for a failed store read or F-006 refusal, as F-013's doors give it. */
export function problemOfStoreFailure(failure: ConnectorFailureResult, shape: DoorShape): DoorProblem {
  return problemOfFailure(failure, shape);
}
