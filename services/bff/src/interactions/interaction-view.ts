// The interaction as its page shows it (F-016 FR-016, FR-018; contracts/interaction-bff.openapi.yaml InteractionView).
// Built only from rows F-006 gave the signed-in user: a field hidden from the user is null and named in `maskedFields`,
// a person or a link the user may not open is not here at all, and what buttons show is F-006's decision, never a
// role name (data-model section 3).
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type Action, type UserAccess } from "../../../../packages/access-model";
import { decideInteractionEdit, stakeholderOwnersAmong } from "../access/access-changes";
import { rememberDraftOwners } from "../access/access-reads";
import { factsOf, hiddenFieldsOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import { hubUserNamesOf, internalPersonName } from "../register/register-facts";
import { TimelineReadFailure } from "../timeline/entry-kinds";
import { entryPeopleOf, type EntryPeopleRead } from "./entry-people";
import { filledFollowUpPlaces, type FollowUpRegistration } from "./follow-up-places";
import { interactionTypesOf, typeRefOf } from "./interaction-types";

/** The five text fields, in the order the page shows them. */
const TEXT_FIELDS = ["summary", "notes", "decisions", "outcomes", "stakeholderViews"] as const;
/** The fields the page needs; F-006 adds the facts a decision reads. */
export const INTERACTION_VIEW_FIELDS = ["subject", "interactionType", "occurredAt", "status", "sourceType", "responsiblePerson", "removal", "state", ...TEXT_FIELDS];
const SOURCE_TYPES: readonly string[] = ["email", "calendar-event", "document"];
const ACTIONS: readonly Action[] = ["view", "edit", "approve", "export", "delete"];
const TOPIC_FIELDS = ["name", "active"];
/** Asked for with the people and organisations, to name the owner and decide the edit without reading them again. */
const ALSO_READ = { personFields: ["givenName", "familyName", "hubUser", "personType", "responsiblePerson", "state"], organisationFields: ["responsiblePerson"] };

const textOf = (value: unknown): string | null => (typeof value === "string" ? value : null);

/** Whether the person is one of our staff, which decides the side of the roles they can hold (FR-015). */
const personTypeOf = (person: StoredRecord | undefined): "external" | "internal" => (person?.personType === "internal" ? "internal" : "external");

/** Unwraps a register read, so a failed store read fails the whole page. */
function readOrThrow<T>(read: { ok: true; value: T } | { ok: false; failure: ConstructorParameters<typeof TimelineReadFailure>[0] }): T {
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return read.value;
}

/** Whether the row is out of the default lists: removed, so the page is as good as missing (contract getInteraction). */
export const isRemoved = (row: StoredRecord): boolean => row.state === "archived" || (row.removal !== undefined && row.removal !== null);

/**
 * What the buttons may offer. The decisions are asked of F-006 on this interaction's own facts: an edit needs the
 * linked stakeholders' owners (Q6), the two removals are two different rights, and a restore is the right of the kind
 * that removed it. Every write door decides again.
 * The follow-up places are the ones a later feature has filled and whose record this user may create where the interaction
 * is (F-006 `create`): none until F-021 to F-023 fill them (FR-025).
 */
async function interactionActionsOf(reader: RegisterReader, user: UserAccess, row: StoredRecord, read: EntryPeopleRead) {
  const facts = factsOf("interaction", row);
  const linkedOwners = async () => stakeholderOwnersAmong(read.people.values(), read.organisations);
  // The owners come from rows already read, so no read can fail here.
  const edit = await decideInteractionEdit(reader.request, row.id, row, linkedOwners);
  const mayEdit = "allowed" in edit && edit.allowed;
  const mayCreateThere = ({ table }: FollowUpRegistration) =>
    decideAction(user, "create", factsOf(table, { scope: facts.scope, sensitivity: facts.sensitivity, responsiblePerson: user.hubUserId })).allowed;
  return {
    mayEdit,
    mayConfirm: mayEdit && row.status === "draft",
    maySoftDelete: decideAction(user, "delete", { ...facts, removalKind: "soft-delete" }).allowed,
    mayArchive: decideAction(user, "delete", { ...facts, removalKind: "archive" }).allowed,
    mayRestore: false,
    followUpPlaces: filledFollowUpPlaces().filter(mayCreateThere).map((registration) => registration.place) as string[],
  };
}

/** The topics an interaction is on, as references; a retired topic stays shown. */
async function topicsOf(reader: RegisterReader, interactionId: string) {
  const related = await reader.request.store.listRelated("interaction", interactionId, "topics", { fields: TOPIC_FIELDS });
  if (related.status === "failure") throw new TimelineReadFailure(related);
  return related.value.records
    .map((topic) => ({ id: topic.id, name: textOf(topic.name) ?? "", retired: topic.active === false }))
    .sort((first, second) => (first.name < second.name ? -1 : first.name > second.name ? 1 : first.id < second.id ? -1 : 1));
}

/**
 * The interaction's owner by name. An owner who is also one of its people is named from the row already read, by the
 * same rule as `hubUserNamesOf` (a current internal person); any other owner is read.
 */
async function ownerOf(reader: RegisterReader, ownerId: string, people: EntryPeopleRead["people"]) {
  const onIt = [...people.values()].find((person) => person.hubUser === ownerId && person.personType === "internal" && person.state !== "archived");
  const name = onIt === undefined ? "" : internalPersonName(onIt);
  return name ? { id: ownerId, displayName: name } : readOrThrow(await hubUserNamesOf(reader, [ownerId]))(ownerId);
}

/**
 * The page of one interaction the user may open. A failed store read throws a `TimelineReadFailure`; the door turns it
 * into the one problem for the failure, so no part of a page is ever shown.
 */
export async function interactionViewOf(reader: RegisterReader, row: StoredRecord) {
  const user = await reader.user();
  const types = await interactionTypesOf(reader);
  rememberDraftOwners(reader.request, [{ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson }]);

  const read = await entryPeopleOf(reader, [{ id: row.id, occurredAt: Date.parse(String(row.occurredAt)) }], ALSO_READ);
  // The links tell which role each person holds on which link; only the people the user may open are kept.
  const visiblePeople = (read.peopleOf.get(row.id) ?? []).map((person) => ({
    ...person,
    personType: personTypeOf(read.people.get(person.id)),
    links: read.links.filter((link) => link.person === person.id && typeof link.role === "string").map((link) => ({ linkId: link.id, roleId: String(link.role) })),
  }));
  // `people` holds those with a role. A draft's person on a link with none is given apart, so no screen drops them.
  const peopleWithoutRole = visiblePeople
    .filter((person) => read.links.some((link) => link.person === person.id && typeof link.role !== "string"))
    .map(({ id, displayName, organisationName, personType }) => ({ id, displayName, organisationName, personType }));

  const ownerId = textOf(row.responsiblePerson);
  const owner = ownerId === null ? undefined : await ownerOf(reader, ownerId, read.people);
  const hidden = hiddenFieldsOf(user, "interaction");
  const sourceType = textOf(row.sourceType);

  return {
    id: row.id,
    version: String(row.version ?? ""),
    type: typeRefOf(types, textOf(row.interactionType) ?? ""),
    occurredAt: String(row.occurredAt),
    subject: textOf(row.subject) ?? "",
    status: row.status === "draft" ? "draft" : "confirmed",
    owner: owner ?? { id: ownerId ?? "", displayName: "Hub user" },
    sensitivity: String(row.sensitivity ?? "general"),
    removal: null,
    fields: Object.fromEntries(TEXT_FIELDS.map((name) => [name, hidden.includes(name) ? null : textOf(row[name])])),
    maskedFields: TEXT_FIELDS.filter((name) => hidden.includes(name)),
    topics: await topicsOf(reader, row.id),
    people: visiblePeople.filter((person) => person.links.length > 0),
    peopleWithoutRole,
    source: sourceType !== null && SOURCE_TYPES.includes(sourceType) ? { sourceType } : null,
    allowedActions: ACTIONS.filter((action) => decideAction(user, action, factsOf("interaction", row)).allowed),
    interactionActions: await interactionActionsOf(reader, user, row, read),
  };
}
