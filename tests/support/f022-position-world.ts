// Test support for F-022's records-mock rules (T010; CR-F022-03; rules RS-38 to RS-44 of the mock, which the plan calls
// RS-20 to RS-26). It starts the records mock, names the seeded users by what they do, builds a position in any state
// with the mock's test hook (so a case does not need ten calls of set-up) and calls the three store actions over HTTP,
// as the signed-in user. Every value is invented. The mock is called directly here, never through CON-08, so a connector
// fault cannot hide a mock fault (the connector side is T012 and T013).
import { createHash, randomUUID } from "node:crypto";
import { resolveSeededUserId, seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { scopeOptionOf, sensitivityOptionOf } from "../../mocks/record-store/columns";
import { API, type MockReply, type RunningRecordsMock } from "./records-mock-client";

export const POSITIONS = "srih_positions";
export const VERSIONS = "srih_positionversions";
export const ACCESS_LOG = "srih_accesslogentries";
const ACTION_PREFIX = "Microsoft.Dynamics.CRM";

// ----- who is who -----

/** An engager who may see network records up to sensitive; owns the positions of most cases. */
export const OWNER = "SEED-USER-001";
/** A second engager of the same scope: sees an approved position, owns nothing of it. */
export const OTHER_ENGAGER = "SEED-USER-002";
/** The S&E Lead of both scopes. */
export const LEAD = "SEED-USER-004";
/** The seeded SRIH Approver of the network scope. */
export const APPROVER = "SEED-USER-005";
/** An engager of the retail-facing scope only: cannot open a network position at all. */
export const OUTSIDE_SCOPE = "SEED-USER-003";

export const hubIdOf = (user: string): string => resolveSeededUserId(user) as string;

function pickUser(label: string, matches: (user: SeededUser) => boolean, needsNetworkScope = true): string {
  const found = seededUsers().find((user) => matches(user) && (!needsNetworkScope || (user.scopes.includes("network") && user.clearance.network !== undefined)));
  if (!found) throw new Error(`The seeded users hold no ${label}${needsNetworkScope ? " of the network scope" : ""}.`);
  return found.hubUserId;
}

/** A second SRIH Approver of the network scope, who is not the one the aliases name. */
export const OTHER_APPROVER = pickUser("second approver", (user) => user.roles.includes("approver") && user.hubUserId !== hubIdOf(APPROVER));
export const DATA_STEWARD = pickUser("data steward", (user) => user.roles.length === 1 && user.roles[0] === "data_steward");
/**
 * A user whose only role is Relationship Owner: sees business records, holds no update right and no approver right. The seed
 * gives this persona no scope, so a case that needs them to open a network position calls `giveNetworkScope` first.
 */
export const RELATIONSHIP_OWNER_ONLY = pickUser("relationship owner", (user) => user.roles.length === 1 && user.roles[0] === "relationship_owner", false);

/** The test hook that gives the Relationship Owner persona the network scope for the rest of the run (a reset undoes it). */
export function giveNetworkScope(running: RunningRecordsMock): void {
  running.mock.changeUserAccess(running.run.runId, RELATIONSHIP_OWNER_ONLY, { scopes: ["network"], clearance: "sensitive" });
}

// ----- building rows -----

export type PositionStatus = "never-approved" | "approved" | "retired";
export type VersionStatus = "draft" | "in-review" | "approved" | "discarded";

export interface WorldSpec {
  positionStatus: PositionStatus;
  /** The status of the open or last version, or none for a new position with no version yet. */
  version?: VersionStatus;
  owner?: string;
  authors?: string[];
  /** The named approver; none by default. */
  approver?: string;
  /** An approved position with a current approved version 1 (default for `approved` and `retired`). */
  withApprovedVersion?: boolean;
  title?: string;
}

export interface World {
  positionId: string;
  /** The open version, or the one `version` names. */
  versionId?: string;
  approvedVersionId?: string;
}

const optionRow = { srih_scope: scopeOptionOf("network"), srih_sensitivity: sensitivityOptionOf("general") };

function unique(ids: string[]): string[] {
  return [...new Set(ids)];
}

/** What the store's audience rule gives a version: owner and authors, and the named approver while In review. */
export function audienceOf(status: VersionStatus, owner: string, authors: string[], approver?: string): string[] {
  if (status === "draft") return unique([owner, ...authors]);
  if (status === "in-review") return unique([owner, ...authors, ...(approver ? [approver] : [])]);
  return [];
}

/**
 * Puts a position and its versions straight into the run, as stored rows, with the audience a correct store would have
 * set. It does not go through the rules: it is the arrange step, and the rules are what the case then tests.
 */
export function buildWorld(running: RunningRecordsMock, spec: WorldSpec): World {
  const { runId } = running.run;
  const owner = hubIdOf(spec.owner ?? OWNER);
  const authors = (spec.authors ?? [spec.owner ?? OWNER]).map(hubIdOf);
  const approver = spec.approver === undefined ? undefined : hubIdOf(spec.approver);
  const positionId = randomUUID();
  const world: World = { positionId };
  const versions: Array<Record<string, unknown>> = [];
  const hasApproved = spec.withApprovedVersion ?? spec.positionStatus !== "never-approved";
  if (hasApproved) {
    world.approvedVersionId = randomUUID();
    versions.push(versionRow(world.approvedVersionId, positionId, 1, "approved", authors, [], 1));
  }
  const openNumber = hasApproved ? 2 : 1;
  if (spec.version !== undefined) {
    world.versionId = randomUUID();
    versions.push(versionRow(world.versionId, positionId, openNumber, spec.version, authors, audienceOf(spec.version, owner, authors, approver), spec.version === "in-review" ? 1 : 0));
  }
  const open = spec.version === "draft" || spec.version === "in-review";
  const positionAudience = spec.positionStatus === "never-approved"
    ? (open ? audienceOf(spec.version as VersionStatus, owner, authors, approver) : unique([owner, ...authors]))
    : [];
  running.mock.addRows(runId, POSITIONS, [{
    srih_positionid: positionId, srih_title: spec.title ?? "Synthetic position", srih_positiontype: "position-statement",
    srih_status: spec.positionStatus, srih_audience: positionAudience, ...optionRow,
    _srih_responsibleperson_value: owner,
    ...(approver ? { _srih_approver_value: approver } : {}),
    ...(world.approvedVersionId && spec.positionStatus === "approved" ? { _srih_currentapprovedversion_value: world.approvedVersionId } : {}),
  }], (row) => row.srih_positionid as string);
  running.mock.addRows(runId, VERSIONS, versions, (row) => row.srih_positionversionid as string);
  return world;
}

/**
 * What an In review version's fingerprint is: a hash of the content that was submitted. The same recipe as the mock's
 * (mocks/record-store/position-actions.ts); the approve cases that arrange an In review row by hand fail if they differ.
 */
export function fingerprintOfContent(content: { body: string; proposedTitle: string; proposedType: string; proposedIssue?: string }): string {
  return createHash("sha256").update(JSON.stringify({ ...content, proposedIssue: content.proposedIssue ?? null })).digest("hex");
}

function versionRow(id: string, positionId: string, number: number, status: VersionStatus, authors: string[], audience: string[], submissionNumber: number): Record<string, unknown> {
  const content = { body: `Synthetic wording ${number}`, proposedTitle: "Synthetic position", proposedType: "position-statement" };
  return {
    srih_positionversionid: id, _srih_position_value: positionId, srih_versionnumber: number, srih_body: content.body,
    srih_proposedtitle: content.proposedTitle, srih_proposedtype: content.proposedType, srih_status: status,
    srih_locked: status === "approved", srih_authors: authors, srih_audience: audience, srih_submissionnumber: submissionNumber,
    ...(status === "in-review" ? { srih_submittedfingerprint: fingerprintOfContent(content) } : {}),
    ...optionRow,
  };
}

// ----- plain calls -----

export const scopeOption = scopeOptionOf("network");

export function newPositionBody(owner: string = OWNER, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    srih_title: "Synthetic position", srih_positiontype: "position-statement", srih_scope: scopeOptionOf("network"),
    srih_sensitivity: sensitivityOptionOf("general"), "srih_responsibleperson@odata.bind": `/systemusers(${hubIdOf(owner)})`, ...extra,
  };
}

export function newVersionBody(positionId: string, number: number, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    "srih_position@odata.bind": `/${POSITIONS}(${positionId})`, srih_versionnumber: number, srih_status: "draft",
    srih_body: "Synthetic wording", srih_proposedtitle: "Synthetic title", srih_proposedtype: "key-message", ...extra,
  };
}

export const createdId = (): string => randomUUID();

export function plainCreate(running: RunningRecordsMock, as: string, entitySet: string, id: string, body: Record<string, unknown>): Promise<MockReply> {
  return running.call(as, "PATCH", `${API}/${entitySet}(${id})`, { body, headers: { "If-None-Match": "*" } });
}

export function plainUpdate(running: RunningRecordsMock, as: string, entitySet: string, id: string, body: Record<string, unknown>, ifMatch?: string): Promise<MockReply> {
  const version = ifMatch ?? running.mock.readVersion(running.run.runId, entitySet, id) ?? "*";
  return running.call(as, "PATCH", `${API}/${entitySet}(${id})`, { body, headers: { "If-Match": version } });
}

export function rowOf(running: RunningRecordsMock, entitySet: string, id: string): Record<string, unknown> | undefined {
  return running.mock.readRow(running.run.runId, entitySet, id);
}

export const versionOf = (running: RunningRecordsMock, entitySet: string, id: string): string => running.mock.readVersion(running.run.runId, entitySet, id) as string;

/** Every access log entry the run holds that names the record. */
export function logEntriesFor(running: RunningRecordsMock, recordId: string): Array<Record<string, unknown>> {
  return running.mock.readRows(running.run.runId, ACCESS_LOG).filter((entry) => String(entry.srih_recordids ?? "").split("\n").includes(recordId));
}

export const messageOf = (reply: MockReply): string => String(reply.body?.error?.message ?? "");

// ----- the three actions -----

export type ActionName = "srih_PositionOpenVersionState" | "srih_DiscardOpenDraft" | "srih_ChangePositionState";

export function actionPath(positionId: string, action: ActionName): string {
  return `${API}/${POSITIONS}(${positionId})/${ACTION_PREFIX}.${action}`;
}

export interface ActionCall {
  as: string;
  positionId: string;
  action: ActionName;
  body: Record<string, unknown>;
  /** The row version sent as If-Match; omitted when `undefined`. */
  ifMatch?: string;
}

export function callAction(running: RunningRecordsMock, call: ActionCall): Promise<MockReply> {
  return running.call(call.as, "POST", actionPath(call.positionId, call.action), {
    body: call.body, headers: call.ifMatch === undefined ? {} : { "If-Match": call.ifMatch },
  });
}

/** A change of `changePositionState`, with a fresh LogRequestId and the right row version as If-Match. */
export function change(running: RunningRecordsMock, as: string, world: World, body: Record<string, unknown>, options: { onPosition?: boolean; ifMatch?: string } = {}): Promise<MockReply> {
  const ifMatch = options.ifMatch ?? (options.onPosition
    ? versionOf(running, POSITIONS, world.positionId)
    : versionOf(running, VERSIONS, String(body.VersionId ?? world.versionId)));
  return callAction(running, { as, positionId: world.positionId, action: "srih_ChangePositionState", body: { LogRequestId: randomUUID(), ...body }, ifMatch });
}

export function openVersionState(running: RunningRecordsMock, as: string, positionId: string, extra: Record<string, unknown> = {}): Promise<MockReply> {
  return callAction(running, { as, positionId, action: "srih_PositionOpenVersionState", body: { LogRequestId: randomUUID(), ...extra } });
}

export function discardOpenDraft(running: RunningRecordsMock, as: string, world: World, ifMatch?: string): Promise<MockReply> {
  return callAction(running, {
    as, positionId: world.positionId, action: "srih_DiscardOpenDraft", body: { LogRequestId: randomUUID() },
    ifMatch: ifMatch ?? versionOf(running, POSITIONS, world.positionId),
  });
}
