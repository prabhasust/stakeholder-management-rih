// Port: may this caller take this job action? (F-006 FR-025, FR-011; contracts/access-model-port.md section 6.)
// The background service asks the same access decision as the backend-for-frontend, made from the caller's token
// groups and the access settings, never from the caller kind. A job action is `edit` on the `configuration` class
// (A-09), so only `hub_administrator` holds it.
import type { Decision } from "../../../../../packages/access-model";

/** The three job actions a person may take by hand. */
export type JobAction = "manual-trigger" | "send-back" | "discard";

export interface AccessDecisionSource {
  /** `callerTokenGroups` is the verified token's groups claim; undefined (no claim) gives no role, so a refusal. */
  mayTakeJobAction(callerTokenGroups: readonly string[] | undefined, callerId: string, jobAction: JobAction): Promise<Decision>;
}
