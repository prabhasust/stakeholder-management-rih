// The Graph-to-canonical mapping, in one place (FR-018, SIM-CON-07). A reply that does not have the expected shape is
// refused here as bad data: nothing is guessed and no partial list is returned.
import type {
  DirectoryGroup, DirectoryMember, DirectoryMemberAccount, DirectoryUser, DirectoryUserAccountWithWorkContact, WorkContact,
} from "./index";

/** The eight user fields asked for, and no others (FR-016, data minimisation). */
export const USER_SELECT_FIELDS = ["id", "displayName", "givenName", "surname", "userPrincipalName", "mail", "jobTitle", "accountEnabled"] as const;
export const GROUP_SELECT_FIELDS = ["id", "displayName"] as const;
export const MEMBER_SELECT_FIELDS = ["id", "displayName"] as const;
/** F-009: the pick-up asks for the id and whether the account may sign in, nothing else (P-03, data minimisation). */
export const ACCOUNT_SELECT_FIELDS = ["id", "accountEnabled"] as const;
/**
 * F-014 CR-F014-02: the two fields the internal-people sync also needs, the work phones and the unit (FR-023). They
 * are asked for only when a caller passes `{ workContact: true }`, so every other caller reads what it did before.
 */
export const WORK_CONTACT_FIELDS = ["businessPhones", "department"] as const;
export const USER_WORK_CONTACT_SELECT_FIELDS = [...USER_SELECT_FIELDS, ...WORK_CONTACT_FIELDS] as const;
export const ACCOUNT_WORK_CONTACT_SELECT_FIELDS = [...ACCOUNT_SELECT_FIELDS, ...WORK_CONTACT_FIELDS] as const;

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

/**
 * F-014 CR-F014-02: the work phone and unit. Graph gives `businessPhones` as a list; the hub keeps the first, and an
 * empty or missing list is no phone. A `department` that is missing or null is no unit.
 */
function workContactOf(item: GraphObject): WorkContact {
  const phones = item.businessPhones;
  if (phones !== undefined && phones !== null && (!Array.isArray(phones) || phones.some((phone) => typeof phone !== "string"))) {
    throw new BadGraphData("An item has businessPhones that are not a list of text.");
  }
  const [firstPhone] = (phones ?? []) as string[];
  return { workPhone: firstPhone ?? null, unit: optionalText(item, "department") };
}

export function mapGraphUserWithWorkContact(raw: unknown): DirectoryUser & WorkContact {
  return { ...mapGraphUser(raw), ...workContactOf(asObject(raw)) };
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

/** The two fields the pick-up keeps; anything else a reply carries is dropped here. */
function accountOf(item: GraphObject): DirectoryMemberAccount {
  if (typeof item.accountEnabled !== "boolean") throw new BadGraphData("An item has no usable accountEnabled.");
  return { objectId: requiredText(item, "id"), accountEnabled: item.accountEnabled };
}

/** F-009: a member with its account state when it is a user, and undefined when it is another kind of object. */
export function mapGraphMemberAccount(raw: unknown): DirectoryMemberAccount | undefined {
  const item = asObject(raw);
  if (item["@odata.type"] !== "#microsoft.graph.user") return undefined;
  return accountOf(item);
}

/**
 * F-009: the reply to `GET /users/{id}` for the user asked about. The same account sent twice (a duplicated reply)
 * counts once; two different accounts, or an account for another user, are bad data.
 */
export function mapUserAccountReply(body: unknown, userObjectId: string): { account: DirectoryMemberAccount; duplicateCount: number } {
  return mapOneAccount(body, userObjectId, accountOf);
}

/** F-014 CR-F014-02: the same reply read with the work phone and unit (`{ workContact: true }`). */
export function mapUserAccountWithWorkContactReply(body: unknown, userObjectId: string): { account: DirectoryUserAccountWithWorkContact; duplicateCount: number } {
  return mapOneAccount(body, userObjectId, (item) => ({ ...accountOf(item), ...workContactOf(item) }));
}

/** One account from a single-user reply, by `readAccount`. Every copy in a duplicated reply must say the same. */
function mapOneAccount<T extends DirectoryMemberAccount>(body: unknown, userObjectId: string, readAccount: (item: GraphObject) => T): { account: T; duplicateCount: number } {
  const replies = Array.isArray(body) ? body : [body];
  if (replies.length === 0) throw new BadGraphData("The reply holds no account.");
  const accounts = replies.map((reply) => readAccount(asObject(reply)));
  const [account] = accounts;
  if (accounts.some((other) => JSON.stringify(other) !== JSON.stringify(account))) {
    throw new BadGraphData("The reply holds two different accounts.");
  }
  if (account.objectId.toLowerCase() !== userObjectId.toLowerCase()) throw new BadGraphData("The reply is for another user.");
  return { account, duplicateCount: accounts.length - 1 };
}

/** One page of a Graph listing: its items and the address of the next page, if any. */
export function readPage(body: unknown): { items: unknown[]; nextLink: string | undefined } {
  const page = asObject(body);
  if (!Array.isArray(page.value)) throw new BadGraphData("A page has no list of items.");
  const next = page["@odata.nextLink"];
  if (next !== undefined && typeof next !== "string") throw new BadGraphData("A page has a next link that is not text.");
  return { items: page.value, nextLink: next };
}
