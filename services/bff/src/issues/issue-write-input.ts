// F-022 T030 (FR-001, FR-002, FR-008, FR-025; contract IssueCreate, IssueChange, IssueLinkRequest): the bodies of the three issue writes,
// checked against the contract's limits before anything is read. A refusal names the field at fault and never its value. No unknown
// property is accepted: it is named and refused, so a caller cannot send a status, an owner or a scope the contract does not take.
import { ISSUE_TYPES, type IssueType } from "./issue-views";

export type InputCheck<T> = { ok: true; value: T } | { ok: false; field: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCOPES = ["network", "retail-facing", "network-and-retail-facing", "hub-wide"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;
const MOST_LINKS = 100;
/** At most this many interaction and position writes in one create, the interaction of `fromInteraction` included (they share the first change set). */
export const MOST_RELATION_WRITES = 8;

export type LinkRequest =
  | { kind: "person"; person: string; role: string }
  | { kind: "interaction"; interaction: string }
  | { kind: "position"; position: string };

export interface NewIssue {
  title: string; issueType: IssueType; stateOfPlay: string; description?: string; category?: string;
  scope?: (typeof SCOPES)[number]; sensitivity: (typeof SENSITIVITIES)[number]; fromInteraction?: string; links: LinkRequest[];
}
export interface IssueChange {
  title?: string; issueType?: IssueType; stateOfPlay?: string; description?: string | null; category?: string | null; status?: "open" | "closed";
}

const fail = (field: string): { ok: false; field: string } => ({ ok: false, field: field.slice(0, 60) });
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, least: number, most: number): value is string => typeof value === "string" && value.length >= least && value.length <= most;
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === "string" && (list as readonly string[]).includes(value);
/** A title or a state of play that is only spaces is as empty as no text. */
const hasContent = (value: string) => value.trim().length > 0;

/** The first property of the body that is not one of `names`, or undefined. */
const unknownProperty = (body: Record<string, unknown>, names: readonly string[]) => Object.keys(body).find((name) => !names.includes(name));

/**
 * One link of a request. `named` is the field a refusal names when the link is malformed as a whole: `person`, `interaction` or
 * `position` for the link door, `links` inside a create. A person link with no role names `role` in both.
 */
export function linkRequestOf(body: unknown, named: { whole: string; person: string; interaction: string; position: string }): InputCheck<LinkRequest> {
  if (!isObject(body)) return fail(named.whole);
  const present = ["person", "interaction", "position"].filter((name) => name in body);
  if (present.length !== 1) return fail(named.whole);
  const extra = unknownProperty(body, present[0] === "person" ? ["person", "role"] : [present[0]]);
  if (extra !== undefined) return fail(extra);
  if ("person" in body) {
    if (!isUuid(body.person)) return fail(named.person);
    if (!isUuid(body.role)) return fail("role");
    return { ok: true, value: { kind: "person", person: body.person.toLowerCase(), role: body.role.toLowerCase() } };
  }
  if ("interaction" in body) return isUuid(body.interaction) ? { ok: true, value: { kind: "interaction", interaction: body.interaction.toLowerCase() } } : fail(named.interaction);
  return isUuid(body.position) ? { ok: true, value: { kind: "position", position: body.position.toLowerCase() } } : fail(named.position);
}

const CREATE_FIELDS = ["title", "issueType", "stateOfPlay", "description", "category", "scope", "sensitivity", "fromInteraction", "links"];

/** The body of createIssue. */
export function newIssueOf(body: unknown): InputCheck<NewIssue> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, CREATE_FIELDS);
  if (extra !== undefined) return fail(extra);
  if (!text(body.title, 1, 200) || !hasContent(body.title)) return fail("title");
  if (!oneOf(ISSUE_TYPES, body.issueType)) return fail("issueType");
  if (!text(body.stateOfPlay, 1, 4000) || !hasContent(body.stateOfPlay)) return fail("stateOfPlay");
  if (body.description !== undefined && !text(body.description, 0, 4000)) return fail("description");
  if (body.category !== undefined && !isUuid(body.category)) return fail("category");
  if (body.scope !== undefined && !oneOf(SCOPES, body.scope)) return fail("scope");
  if (!oneOf(SENSITIVITIES, body.sensitivity)) return fail("sensitivity");
  if (body.fromInteraction !== undefined && !isUuid(body.fromInteraction)) return fail("fromInteraction");
  const asked = body.links ?? [];
  if (!Array.isArray(asked) || asked.length > MOST_LINKS) return fail("links");
  const links: LinkRequest[] = [];
  for (const entry of asked) {
    const link = linkRequestOf(entry, { whole: "links", person: "links", interaction: "links", position: "links" });
    if (!link.ok) return link;
    links.push(link.value);
  }
  const fromInteraction = typeof body.fromInteraction === "string" ? body.fromInteraction.toLowerCase() : undefined;
  const relationWrites = links.filter((link) => link.kind !== "person" && !(link.kind === "interaction" && link.interaction === fromInteraction)).length + (fromInteraction === undefined ? 0 : 1);
  if (relationWrites > MOST_RELATION_WRITES) return fail("links");
  return {
    ok: true,
    value: {
      title: body.title, issueType: body.issueType, stateOfPlay: body.stateOfPlay, sensitivity: body.sensitivity, links,
      ...(body.description === undefined ? {} : { description: body.description as string }), ...(body.category === undefined ? {} : { category: (body.category as string).toLowerCase() }),
      ...(body.scope === undefined ? {} : { scope: body.scope as NewIssue["scope"] }), ...(fromInteraction === undefined ? {} : { fromInteraction }),
    },
  };
}

const CHANGE_FIELDS = ["title", "issueType", "stateOfPlay", "description", "category", "status"];

/** The body of updateIssue: at least one field, each inside the contract's limits. */
export function issueChangeOf(body: unknown): InputCheck<IssueChange> {
  if (!isObject(body)) return fail("body");
  const extra = unknownProperty(body, CHANGE_FIELDS);
  if (extra !== undefined) return fail(extra);
  if (Object.keys(body).length === 0) return fail("body");
  const change: IssueChange = {};
  if ("title" in body) { if (!text(body.title, 1, 200) || !hasContent(body.title)) return fail("title"); change.title = body.title; }
  if ("issueType" in body) { if (!oneOf(ISSUE_TYPES, body.issueType)) return fail("issueType"); change.issueType = body.issueType; }
  if ("stateOfPlay" in body) { if (!text(body.stateOfPlay, 1, 4000) || !hasContent(body.stateOfPlay)) return fail("stateOfPlay"); change.stateOfPlay = body.stateOfPlay; }
  if ("description" in body) { if (body.description !== null && !text(body.description, 0, 4000)) return fail("description"); change.description = body.description as string | null; }
  if ("category" in body) { if (body.category !== null && !isUuid(body.category)) return fail("category"); change.category = body.category === null ? null : (body.category as string).toLowerCase(); }
  if ("status" in body) { if (!oneOf(["open", "closed"] as const, body.status)) return fail("status"); change.status = body.status; }
  return { ok: true, value: change };
}
