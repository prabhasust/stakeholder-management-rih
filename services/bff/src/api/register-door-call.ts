// F-014: what a register door is given and what it gives back (contracts/register-bff.openapi.yaml). Kept apart from
// register-doors.ts so the read doors and the write doors (register-write-doors.ts) share them without importing
// each other (dependency-cruiser refuses an import cycle).
import type { AccessSettingsReader } from "../access/access-settings-reader";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import type { WhoCanSeeResolver } from "../records/trust-facts";
import type { IdempotentReplies } from "./idempotent-replies";
import type { BackendAccessServices } from "./me-access-route";
import type { CursorKey } from "./record-cursor";
import type { DoorProblem } from "./register-problems";

export type RegisterOperation =
  | "listStakeholders" | "searchStakeholders" | "createPerson" | "getPersonRecord" | "updatePerson"
  | "createOrganisation" | "getOrganisationRecord" | "updateOrganisation" | "getOrganisationTree" | "listOrganisationPeople"
  | "archiveStakeholder" | "confirmStakeholder" | "changePrimaryOwner" | "addSecondaryOwner" | "endSecondaryOwner"
  | "checkDuplicates" | "listReferenceValues" | "addReferenceValue" | "changeReferenceValue" | "reorderReferenceValues" | "countsByOrganisationType";

export interface RegisterRoute {
  operation: RegisterOperation;
  /** The path values, as sent; each door checks its own against the contract's limits. */
  id?: string;
  kind?: string;
  list?: string;
  assignmentId?: string;
}

export type RegisterDoorOutcome =
  | { kind: "ok"; body: unknown; /** 201 for a create; 200 when not given. */ status?: 201 }
  | { kind: "problem"; problem: DoorProblem }
  | { kind: "not_built" };

/**
 * The replies of the write doors (contract `IdempotencyKey`): a repeat with the same key gets the first reply. A
 * repeat sent while the first is still being served waits for it (`inFlight`), so two sends at once change once.
 */
export interface RegisterReplies {
  kept: IdempotentReplies<RegisterDoorOutcome>;
  inFlight: Map<string, Promise<RegisterDoorOutcome>>;
}

/** What every door needs from the server. */
export interface RegisterDoorServices {
  access: BackendAccessServices;
  /** Undefined when no key is configured: every list door then answers 503 (fail closed), as F-013's do. */
  cursorKey: CursorKey | undefined;
  settingsReader: AccessSettingsReader;
  diagnostics: AccessDiagnostics;
  /** The words for who can see a record (F-050 FR-017). Without it every record gets the fixed fallback phrase. */
  whoCanSee?: WhoCanSeeResolver;
  /** The hub clock, for which owners are current. */
  now?: () => Date;
  /** The write doors' kept replies; without them every write door answers 503 (fail closed). */
  replies?: RegisterReplies;
  /**
   * The groups a named hub user is in, as F-009's last directory read saw them (nothing for one it did not see or whose
   * account is disabled). A named owner's access is worked out from them (FR-015). The register never holds the
   * membership record itself (P-01). Without this a door that names an owner answers 503 (fail closed).
   */
  groupsOfNamedUser?: (hubUserId: string) => readonly string[] | undefined;
  /** F-022: every hub user F-009's last directory read saw, for the list of people an owner may name to decide a position (FR-013). Without it that door answers 503. */
  knownHubUsers?: () => readonly string[];
  /**
   * F-035: whether F-009's last directory read saw this hub user at all, enabled or not. A disabled leaver is kept in it, so a
   * mention of one is "not sent" rather than a bad request, and an id nobody has is still a bad request.
   */
  isKnownHubUser?: (hubUserId: string) => boolean;
}

export interface RegisterDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  route: RegisterRoute;
  query: URLSearchParams;
  body?: unknown;
  /** The write doors' two headers, as sent. */
  headers?: { idempotencyKey?: string; ifMatch?: string };
}

export type RegisterDoor = (services: RegisterDoorServices, call: RegisterDoorCall) => Promise<RegisterDoorOutcome>;
