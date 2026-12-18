// F-022 T010 (T-CON-03; FR-016, FR-033, NFR-003, SIM-MCK-16; CR-F022-01, CR-F022-03): mock parity. One case table, role x the
// caller's relation to the position (owner, author, named approver, other) x position and version state x operation. Each case is
// sent to the records mock for real, and the mock's accepted or refused is compared with two readings of what should happen:
//   A. the lifecycle rules of data-model.md sections 2, 4 and 5, with the role rights written out in this file (the mock's side);
//   B. the access model's `decideAction` for the role part, with the same lifecycle rules for the rest (the access side, T014/T015).
// Reading A has to pass when the mock is built (T011). Reading B passes when the access model gets its F-022 facts and rules
// (T015), so its test is named for T015 and fails until then. The three actions are called over HTTP because the connector's
// `PositionStorePort` is built later (T013); the plain writes could go through the connector and do not, so one harness serves both.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { scopeOptionOf, sensitivityOptionOf } from "../../mocks/record-store/columns";
import { decideAction, type Action, type RecordFacts, type RoleId, type UserAccess } from "../../packages/access-model";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import {
  APPROVER, buildWorld, change, createdId, DATA_STEWARD, giveNetworkScope, hubIdOf, LEAD, newVersionBody, OTHER_APPROVER, OTHER_ENGAGER, OWNER, plainCreate, plainUpdate,
  POSITIONS, RELATIONSHIP_OWNER_ONLY, VERSIONS, type World, type WorldSpec,
} from "../support/f022-position-world";

// ----- the case table -----

type Role = "engager" | "relationship_owner" | "se_lead" | "approver" | "data_steward";
type Relation = "owner" | "author" | "named-approver" | "other";
type StateId = "never-approved/draft" | "never-approved/in-review" | "never-approved/discarded" | "approved/none" | "approved/draft" | "approved/in-review" | "retired";
type Op =
  | "view" | "create-version" | "edit-draft" | "submit" | "approve" | "return" | "return-to-draft" | "discard" | "retire" | "name-approver"
  | "link" | "review-date" | "owner-change";

const ACTOR: Record<Role, string> = { engager: OWNER, relationship_owner: RELATIONSHIP_OWNER_ONLY, se_lead: LEAD, approver: APPROVER, data_steward: DATA_STEWARD };
const ROLES = Object.keys(ACTOR) as Role[];
const RELATIONS: Relation[] = ["owner", "author", "named-approver", "other"];
const STATES: Record<StateId, Pick<WorldSpec, "positionStatus" | "version">> = {
  "never-approved/draft": { positionStatus: "never-approved", version: "draft" },
  "never-approved/in-review": { positionStatus: "never-approved", version: "in-review" },
  "never-approved/discarded": { positionStatus: "never-approved", version: "discarded" },
  "approved/none": { positionStatus: "approved" },
  "approved/draft": { positionStatus: "approved", version: "draft" },
  "approved/in-review": { positionStatus: "approved", version: "in-review" },
  retired: { positionStatus: "retired" },
};
const OPS: Op[] = ["view", "create-version", "edit-draft", "submit", "approve", "return", "return-to-draft", "discard", "retire", "name-approver", "link", "review-date", "owner-change"];

interface Case {
  role: Role;
  relation: Relation;
  state: StateId;
  op: Op;
  /** Whether the position's named approver is eligible to approve (the owner's return to Draft needs them not to be). */
  approverEligible: boolean;
}

const label = (c: Case): string => `${c.role} as ${c.relation} / ${c.state} / ${c.op}${c.op === "return-to-draft" ? ` (approver ${c.approverEligible ? "eligible" : "not eligible"})` : ""}`;

function allCases(): Case[] {
  return ROLES.flatMap((role) => RELATIONS.flatMap((relation) => (Object.keys(STATES) as StateId[]).flatMap((state) => OPS.flatMap((op) =>
    (op === "return-to-draft" ? [true, false] : [true]).map((approverEligible): Case => ({ role, relation, state, op, approverEligible }))))));
}

// ----- the lifecycle rules, with the role part given -----

/** What a role's rights give for one case; reading A writes them out, reading B asks `decideAction`. */
interface Rights {
  view: boolean;
  create: boolean;
  edit: boolean;
  approve: boolean;
}

const isOwner = (c: Case) => c.relation === "owner";
const isAuthor = (c: Case) => c.relation === "owner" || c.relation === "author";
const isNamed = (c: Case) => c.relation === "named-approver";
const hasOpenVersion = (c: Case) => c.state.endsWith("/draft") || c.state.endsWith("/in-review");
const inDraftAudience = (c: Case) => isAuthor(c);
const inReviewAudience = (c: Case) => isAuthor(c) || isNamed(c);
const openAudience = (c: Case) => (c.state.endsWith("/in-review") ? inReviewAudience(c) : inDraftAudience(c));

/** Who may open the position (data-model section 4): a never-approved one only its audience, any other everyone in scope. */
function visible(c: Case): boolean {
  if (c.state === "never-approved/draft") return inDraftAudience(c);
  if (c.state === "never-approved/in-review") return inReviewAudience(c);
  if (c.state === "never-approved/discarded") return isAuthor(c);
  return true;
}

/** Whether the mock should accept the operation: the lifecycle and audience rules, with `rights` for the role part. */
function accepted(c: Case, rights: Rights): boolean {
  const draftOpen = c.state === "never-approved/draft" || c.state === "approved/draft";
  const reviewOpen = c.state === "never-approved/in-review" || c.state === "approved/in-review";
  if (!visible(c)) return false;
  switch (c.op) {
    case "view": return rights.view;
    case "create-version": return rights.create && (c.state === "approved/none" || (c.state === "never-approved/discarded" && isOwner(c)));
    case "edit-draft": return rights.edit && draftOpen && isAuthor(c);
    case "submit": return rights.edit && draftOpen && isAuthor(c) && c.approverEligible;
    case "approve": return rights.approve && reviewOpen && isNamed(c) && !isAuthor(c);
    case "return": return rights.approve && reviewOpen && isNamed(c);
    case "return-to-draft": return rights.edit && reviewOpen && isOwner(c) && !c.approverEligible;
    case "discard": return rights.edit && draftOpen && isAuthor(c);
    case "retire": return rights.edit && c.state === "approved/none";
    case "name-approver": return rights.edit && isOwner(c) && !reviewOpen && c.state !== "retired";
    case "link":
    case "review-date": return rights.edit && c.state !== "retired" && (c.state === "never-approved/discarded" ? isOwner(c) : hasOpenVersion(c) ? openAudience(c) : true);
    case "owner-change": return rights.edit && (c.state === "approved/none" || (c.state === "never-approved/discarded" && isOwner(c)));
    default: return false;
  }
}

/** Reading A: the role rights of data-model section 5, written out here (an Engager updates only what they own). */
function writtenRights(c: Case): Rights {
  const updates = c.role === "se_lead" || c.role === "data_steward" || (c.role === "engager" && isOwner(c));
  return { view: true, create: updates, edit: updates, approve: c.role === "approver" };
}

// ----- reading B: the access model -----

const SCOPE = "network" as const;
const ME = hubIdOf("SEED-USER-001");
const OWNER_ID = "00000000-0000-4000-8000-00000000f001";
const AUTHOR_ID = "00000000-0000-4000-8000-00000000f002";
const OTHER_ID = "00000000-0000-4000-8000-00000000f003";

function userHolding(role: Role): UserAccess {
  return { hubUserId: ME, roles: [role as RoleId], scopes: [SCOPE], clearance: { network: "restricted" }, holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [] };
}

/** The facts of the position or version, with the F-022 facts T015 adds (`authors`, `namedApprover`) cast in, so this file compiles now. */
function factsFor(c: Case, table: "srih_position" | "srih_positionversion"): RecordFacts {
  const owner = isOwner(c) ? ME : OWNER_ID;
  const authors = isOwner(c) ? [ME] : isAuthor(c) ? [OWNER_ID, ME] : [OWNER_ID];
  const status = table === "srih_position" ? (c.state === "retired" ? "retired" : c.state.startsWith("never") ? "never-approved" : "approved") : "draft";
  const named = isNamed(c) ? ME : (c.approverEligible ? AUTHOR_ID : OTHER_ID);
  // The audience a correct store sets (data-model section 4): owner and authors, and the named approver while In review.
  const audience = [...new Set([owner, ...authors, ...(c.state.endsWith("/in-review") ? [named] : [])])];
  const withF022 = { authors, audience, namedApprover: named, positionStatus: status };
  return {
    table, kindClass: "business", scope: SCOPE, sensitivity: "general", responsiblePerson: owner, status, hasParent: table === "srih_positionversion", isLink: false, ...withF022,
  } as RecordFacts;
}

function decided(c: Case, action: Action, table: "srih_position" | "srih_positionversion"): boolean {
  return decideAction(userHolding(c.role), action, factsFor(c, table)).allowed;
}

/** Reading B's rights: what `decideAction` says for the action this operation stands for. */
function accessModelRights(c: Case): Rights {
  const onVersion = ["create-version", "edit-draft", "submit", "approve", "return", "return-to-draft", "discard"].includes(c.op);
  const table = onVersion ? "srih_positionversion" : "srih_position";
  return {
    view: decided(c, "view", "srih_position"),
    create: decided(c, "create", "srih_positionversion"),
    edit: decided(c, "edit", table),
    approve: decided(c, "approve", "srih_positionversion"),
  };
}

// ----- sending a case to the mock -----

let running: RunningRecordsMock;
const mismatchesA: string[] = [];
const mismatchesB: string[] = [];
let casesRun = 0;

function approverFor(c: Case, actor: string): string {
  if (isNamed(c)) return actor;
  if (c.op === "return-to-draft" && !c.approverEligible) return OTHER_ENGAGER;
  return hubIdOf(actor) === hubIdOf(APPROVER) ? OTHER_APPROVER : APPROVER;
}

function worldFor(c: Case): World {
  const actor = ACTOR[c.role];
  const owner = isOwner(c) ? actor : OTHER_ENGAGER;
  const authors = isOwner(c) ? [actor] : isAuthor(c) ? [OTHER_ENGAGER, actor] : [OTHER_ENGAGER];
  return buildWorld(running, { ...STATES[c.state], owner, authors, approver: approverFor(c, actor) });
}

const newApproverFor = (actor: string): string => (hubIdOf(actor) === hubIdOf(APPROVER) ? OTHER_APPROVER : APPROVER);
// (Both helpers compare hub ids: the actors are given by alias, so comparing the alias with a hub id would never match.)

function seededPerson(): { person: string; role: string } {
  const person = running.mock.readRows(running.run.runId, "contacts")
    .find((row) => row.srih_persontype === "external" && row.srih_scope === scopeOptionOf("network") && row.srih_sensitivity === sensitivityOptionOf("general"));
  const role = running.mock.readRows(running.run.runId, "srih_roles").find((row) => row.srih_side === "stakeholder");
  if (!person || !role) throw new Error("The seed holds no network, general external person or no stakeholder role.");
  return { person: String(person.contactid), role: String(role.srih_roleid) };
}

async function mockAccepts(c: Case): Promise<boolean> {
  const actor = ACTOR[c.role];
  const world = worldFor(c);
  const versionId = world.versionId ?? world.approvedVersionId ?? randomUUID();
  const approvedCount = world.approvedVersionId ? 1 : 0;
  let status: number;
  switch (c.op) {
    case "view": status = (await running.call(actor, "GET", `${API}/${POSITIONS}(${world.positionId})?$select=srih_positionid`)).status; break;
    case "create-version": status = (await plainCreate(running, actor, VERSIONS, createdId(), newVersionBody(world.positionId, approvedCount + 1))).status; break;
    case "edit-draft": status = (await plainUpdate(running, actor, VERSIONS, versionId, { srih_body: "Edited." })).status; break;
    case "submit": status = (await change(running, actor, world, { Change: "submit", VersionId: versionId })).status; break;
    case "approve": status = (await change(running, actor, world, { Change: "approve", VersionId: versionId, SubmissionNumber: 1 })).status; break;
    case "return": status = (await change(running, actor, world, { Change: "return", VersionId: versionId, Comment: "Not yet." })).status; break;
    case "return-to-draft": status = (await change(running, actor, world, { Change: "return-to-draft", VersionId: versionId, Comment: "The approver left." })).status; break;
    case "discard": status = (await change(running, actor, world, { Change: "discard", VersionId: versionId })).status; break;
    case "retire": status = (await change(running, actor, world, { Change: "retire" }, { onPosition: true })).status; break;
    case "name-approver": status = (await change(running, actor, world, { Change: "name-approver", Approver: hubIdOf(newApproverFor(actor)) }, { onPosition: true })).status; break;
    case "link": {
      const { person, role } = seededPerson();
      status = (await plainCreate(running, actor, "srih_links", createdId(), {
        "srih_person@odata.bind": `/contacts(${person})`, "srih_artefact@odata.bind": `/${POSITIONS}(${world.positionId})`,
        "srih_role@odata.bind": `/srih_roles(${role})`, srih_rolesource: "user",
      })).status;
      break;
    }
    case "review-date": status = (await plainUpdate(running, actor, POSITIONS, world.positionId, { srih_nextreviewdate: "2027-06-30" })).status; break;
    case "owner-change": {
      // The owner named must be someone else than the current owner, or the write changes nothing.
      const currentOwner = isOwner(c) ? hubIdOf(actor) : hubIdOf(OTHER_ENGAGER);
      const newOwner = [OTHER_APPROVER, APPROVER, LEAD].find((user) => hubIdOf(user) !== currentOwner) as string;
      status = (await plainUpdate(running, actor, POSITIONS, world.positionId, { "srih_responsibleperson@odata.bind": `/systemusers(${hubIdOf(newOwner)})` })).status;
      break;
    }
    default: throw new Error(`No arrangement for ${c.op}`);
  }
  return status >= 200 && status < 300;
}

beforeAll(async () => {
  running = await startRecordsMock();
  giveNetworkScope(running);
  for (const c of allCases()) {
    const got = await mockAccepts(c);
    casesRun += 1;
    if (got !== accepted(c, writtenRights(c))) mismatchesA.push(`${label(c)}: mock ${got ? "accepted" : "refused"}`);
    // Reading B is computed from the access model; a throw (a fact it does not have yet) is a mismatch too.
    let expectedB: boolean | string;
    try { expectedB = accepted(c, accessModelRights(c)); } catch (error) { expectedB = String(error); }
    if (got !== expectedB) mismatchesB.push(`${label(c)}: mock ${got ? "accepted" : "refused"}, access model and lifecycle say ${String(expectedB)}`);
  }
}, 600_000);
afterAll(async () => { await running.close(); });

describe("T-CON-03 the records mock and the lifecycle rules agree", () => {
  it("nfr_003 runs the whole case table", () => {
    expect(casesRun).toBe(ROLES.length * RELATIONS.length * Object.keys(STATES).length * (OPS.length + 1));
  });

  it("nfr_003 every case is accepted or refused by the mock exactly as the lifecycle rules and the written role rights say", () => {
    expect(mismatchesA.slice(0, 25)).toEqual([]);
  });
});

describe("T-CON-03 the records mock and the access model agree (T015)", () => {
  it("nfr_003 every case is accepted or refused by the mock exactly as decideAction and the lifecycle rules say", () => {
    expect(mismatchesB.slice(0, 25)).toEqual([]);
  });
});
