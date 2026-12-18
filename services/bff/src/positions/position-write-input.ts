// F-022 T043 to T045 (FR-010, FR-011, FR-013, FR-015 to FR-017, FR-020, FR-022, FR-033; contract PositionCreate, VersionContentChange, PositionChange,
// PersonLink, ApproverRequest, PositionOwnerRequest, ApproveRequest, CommentRequest): the bodies of the position writes, checked against the contract's
// limits before anything is read. A refusal names the field at fault and never its value. No unknown property is accepted, so a caller cannot send
// a status, an audience, an author or any other column the store sets (FR-020).
import { linkRequestOf, type InputCheck } from "../issues/issue-write-input";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCOPES = ["network", "retail-facing", "network-and-retail-facing", "hub-wide"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;
export const POSITION_TYPES = ["position-statement", "key-message", "template", "question-handling-note"] as const;

export type PositionType = (typeof POSITION_TYPES)[number];

export interface NewPosition {
  title: string; positionType: PositionType; issue?: string; wording: string; scope?: (typeof SCOPES)[number]; sensitivity: (typeof SENSITIVITIES)[number];
}
/** The content of a version: each field that was sent. `issue` null clears the proposed issue. */
export interface VersionContent { title?: string; positionType?: PositionType; issue?: string | null; wording?: string }

const fail = (field: string): { ok: false; field: string } => ({ ok: false, field: field.slice(0, 60) });
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, least: number, most: number): value is string => typeof value === "string" && value.length >= least && value.length <= most;
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === "string" && (list as readonly string[]).includes(value);
/** A title or wording of only spaces is as empty as none. */
const hasContent = (value: string) => value.trim().length > 0;
const unknownProperty = (body: Record<string, unknown>, names: readonly string[]) => Object.keys(body).find((name) => !names.includes(name));

/** The title, type, issue and wording of a body, each when sent. Shared by a new position and a version change. */
function contentOf(body: Record<string, unknown>): InputCheck<VersionContent> {
  const content: VersionContent = {};
  if ("title" in body) { if (!text(body.title, 1, 200) || !hasContent(body.title)) return fail("title"); content.title = body.title; }
  if ("positionType" in body) { if (!oneOf(POSITION_TYPES, body.positionType)) return fail("positionType"); content.positionType = body.positionType; }
  if ("issue" in body) { if (body.issue !== null && !isUuid(body.issue)) return fail("issue"); content.issue = body.issue === null ? null : (body.issue as string).toLowerCase(); }
  if ("wording" in body) { if (!text(body.wording, 1, 20_000) || !hasContent(body.wording)) return fail("wording"); content.wording = body.wording; }
  return { ok: true, value: content };
}

/** The body of createPosition. */
export function newPositionOf(body: unknown): InputCheck<NewPosition> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, ["title", "positionType", "issue", "wording", "scope", "sensitivity"]);
  if (extra !== undefined) return fail(extra);
  for (const required of ["title", "positionType", "wording"]) if (!(required in body)) return fail(required);
  const content = contentOf(body);
  if (!content.ok) return content;
  if (body.issue === null) return fail("issue");
  if (body.scope !== undefined && !oneOf(SCOPES, body.scope)) return fail("scope");
  if (!oneOf(SENSITIVITIES, body.sensitivity)) return fail("sensitivity");
  const { title, positionType, wording, issue } = content.value;
  return {
    ok: true,
    value: {
      title: title as string, positionType: positionType as PositionType, wording: wording as string, sensitivity: body.sensitivity,
      ...(issue === undefined || issue === null ? {} : { issue }), ...(body.scope === undefined ? {} : { scope: body.scope as NewPosition["scope"] }),
    },
  };
}

/** The body of updatePositionVersion (at least one field) and createPositionVersion (none or some). */
export function versionContentOf(body: unknown, mayBeEmpty: boolean): InputCheck<VersionContent> {
  if (body === undefined && mayBeEmpty) return { ok: true, value: {} };
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, ["title", "positionType", "issue", "wording"]);
  if (extra !== undefined) return fail(extra);
  if (!mayBeEmpty && Object.keys(body).length === 0) return fail("body");
  return contentOf(body);
}

/** The body of updatePosition: the next review date, a real calendar day. */
export function reviewDateOf(body: unknown): InputCheck<{ nextReviewDate: string }> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, ["nextReviewDate"]);
  if (extra !== undefined) return fail(extra);
  const date = body.nextReviewDate;
  const real = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
  return real ? { ok: true, value: { nextReviewDate: date } } : fail("nextReviewDate");
}

/** The body of linkPersonToPosition: a person and one role, nothing else. */
export function personLinkOf(body: unknown): InputCheck<{ person: string; role: string }> {
  if (!isObject(body)) return fail("body");
  if ("interaction" in body || "position" in body) return fail("body");
  const link = linkRequestOf(body, { whole: "body", person: "person", interaction: "interaction", position: "position" });
  if (!link.ok) return link;
  return link.value.kind === "person" ? { ok: true, value: { person: link.value.person, role: link.value.role } } : fail("body");
}

/** One required id in a body of one property: the approver, or the new owner. */
export function oneIdOf(body: unknown, name: "approver" | "owner"): InputCheck<string> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, [name]);
  if (extra !== undefined) return fail(extra);
  return isUuid(body[name]) ? { ok: true, value: (body[name] as string).toLowerCase() } : fail(name);
}

/** The body of returnPositionVersion and returnPositionVersionToDraft: a comment of 1 to 2,000 characters. */
export function commentOf(body: unknown): InputCheck<string> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, ["comment"]);
  if (extra !== undefined) return fail(extra);
  return text(body.comment, 1, 2000) && hasContent(body.comment) ? { ok: true, value: body.comment } : fail("comment");
}

/** The body of approvePositionVersion: the submission number the approver read, a whole number from 1 to 1,000. */
export function submissionNumberOf(body: unknown): InputCheck<number> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, ["submissionNumber"]);
  if (extra !== undefined) return fail(extra);
  const number = body.submissionNumber;
  return typeof number === "number" && Number.isInteger(number) && number >= 1 && number <= 1000 ? { ok: true, value: number } : fail("submissionNumber");
}
