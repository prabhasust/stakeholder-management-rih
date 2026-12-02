// The Graph-to-canonical mapping, in one place (FR-018, SIM-CON-07). A reply that does not have the expected shape is
// refused here as bad data: nothing is guessed and no partial list is returned.
import type { DirectoryGroup, DirectoryMember, DirectoryUser } from "./index";

/** The eight user fields asked for, and no others (FR-016, data minimisation). */
export const USER_SELECT_FIELDS = ["id", "displayName", "givenName", "surname", "userPrincipalName", "mail", "jobTitle", "accountEnabled"] as const;
export const GROUP_SELECT_FIELDS = ["id", "displayName"] as const;
export const MEMBER_SELECT_FIELDS = ["id", "displayName"] as const;

/** The reply did not have the shape the contract gives. */
export class BadGraphData extends Error {}

type GraphObject = Record<string, unknown>;

function asObject(value: unknown): GraphObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new BadGraphData("An item is not an object.");
  return value as GraphObject;
}

function requiredText(item: GraphObject, field: string): string {
  const value = item[field];
  if (typeof value !== "string" || value.length === 0) throw new BadGraphData(`An item has no usable ${field}.`);
  return value;
}

// Graph sends null for a field a user has no value for, and leaves it out when it was not asked for.
function optionalText(item: GraphObject, field: string): string | null {
  const value = item[field];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") throw new BadGraphData(`An item has a ${field} that is not text.`);
  return value;
}

export function mapGraphUser(raw: unknown): DirectoryUser {
  const item = asObject(raw);
  if (typeof item.accountEnabled !== "boolean") throw new BadGraphData("An item has no usable accountEnabled.");
  return {
    objectId: requiredText(item, "id"),
    displayName: requiredText(item, "displayName"),
    givenName: optionalText(item, "givenName"),
    surname: optionalText(item, "surname"),
    userPrincipalName: requiredText(item, "userPrincipalName"),
    mail: optionalText(item, "mail"),
    jobTitle: optionalText(item, "jobTitle"),
    accountEnabled: item.accountEnabled,
  };
}

export function mapGraphGroup(raw: unknown): DirectoryGroup {
  const item = asObject(raw);
  return { objectId: requiredText(item, "id"), displayName: requiredText(item, "displayName") };
}

/** Returns the member when it is a user, and undefined when it is another kind of directory object. */
export function mapGraphMember(raw: unknown): DirectoryMember | undefined {
  const item = asObject(raw);
  if (item["@odata.type"] !== "#microsoft.graph.user") return undefined;
  return { objectId: requiredText(item, "id"), displayName: requiredText(item, "displayName") };
}

/** One page of a Graph listing: its items and the address of the next page, if any. */
export function readPage(body: unknown): { items: unknown[]; nextLink: string | undefined } {
  const page = asObject(body);
  if (!Array.isArray(page.value)) throw new BadGraphData("A page has no list of items.");
  const next = page["@odata.nextLink"];
  if (next !== undefined && typeof next !== "string") throw new BadGraphData("A page has a next link that is not text.");
  return { items: page.value, nextLink: next };
}
