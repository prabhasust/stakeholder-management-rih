// F-015 T033 (FR-014, FR-015, FR-010; data-model section 2, S1 to S5; research R-12): `listRoleSuggestions`, the pending role
// suggestions shown to the owner of a draft interaction in F-016's form.
// A suggestion is shown only when all of these hold, each read as the signed-in user through F-006:
//   S1 the interaction is a Draft the user owns (anything else is 404, or an empty list for a confirmed interaction);
//   S2 the user may open the suggested person (a hidden person is simply not returned by the read);
//   S3 the draft holds no link for that person yet;
//   S4 the field modes capture-item.people and capture-item.roles are not off and the AI switch is on;
//   S5 it is among the first `cap` by suggestion id, cap = max(0, floor((39 - K - K0) / 2)) with K the links the user reads on the
//      draft and K0 those with no role, at most 19, so that one save deciding every shown suggestion fits the 60-write change set.
// Order of reads (W3): the draft, then its pending suggestions, then the settings only when some suggestion is pending, so a draft
// with none makes no settings read. A settings read that fails is 503 and nothing is shown (fail closed). No AI runs here.
// The role a row pre-fills is the suggested role only when F-016 FR-015 would allow it for that person (an active role of the right
// side); otherwise `role` is null and the form shows a plain row with no "AI suggested" mark.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { problemOfStoreFailure } from "../api/register-problems";
import { readAiFieldMode } from "../assistant/ai-controls-routes";
import { readAiSwitch } from "../assistant/ai-switch";
import { isRemoved } from "../interactions/interaction-view";
import { rememberDraftOwners } from "../access/access-reads";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { newOrganisationCache, visibleReferencesOf } from "../register/stakeholder-cards";
import { TimelineReadFailure } from "../timeline/entry-kinds";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The most role-changing writes one save may hold: the form's change set is 60 writes, two for each decided suggestion (research R-12). */
const WRITE_BUDGET = 39;
/** The contract's list limit (RoleSuggestionList maxItems). */
const MOST_SHOWN = 19;
const PENDING_PAGES = 5;

const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };
const textOf = (value: unknown): string | null => (typeof value === "string" ? value : null);

/** How many suggestions may be shown beside `links` links, `withoutRole` of them with no role (research R-12 "Size"). */
export function suggestionCap(links: number, withoutRole: number): number {
  return Math.min(MOST_SHOWN, Math.max(0, Math.floor((WRITE_BUDGET - links - withoutRole) / 2)));
}

/** A failed settings read stops the door: the store failure, never a shorter list. The save door answers it as 503 too. */
export class SettingsUnavailable extends Error {}

/** The suggestions shown for one draft (S1 is already decided by the caller, who has read the draft and knows the user owns it). */
export interface ShownSuggestions {
  /** The pending suggestion rows shown, first by suggestion id; each has its id, `version`, `suggestedPerson` and `suggestedValue`. */
  rows: StoredRecord[];
  /** The people of the shown rows, as the user may open them. */
  personById: ReadonlyMap<string, StoredRecord>;
  more: boolean;
}

const NONE_SHOWN: ShownSuggestions = { rows: [], personById: new Map(), more: false };

/**
 * S2 to S5 for a draft the user owns. The pending rows are read first and the settings only when some are pending (W3); a read
 * that fails throws (`TimelineReadFailure`, or `SettingsUnavailable` for the settings) so no door shows a shorter list.
 */
export async function shownRoleSuggestions(
  services: RegisterDoorServices, call: Pick<RegisterDoorCall, "claims" | "requestId">, reader: RegisterReader, token: string, id: string,
): Promise<ShownSuggestions> {
  const pending = await pendingSuggestions(reader, id);
  if (pending.length === 0) return NONE_SHOWN;
  if (!(await settingsAllow(services, call, token))) return NONE_SHOWN;

  const linksRead = await reader.listIn("link", "artefact", [id], { fields: ["person", "role"] });
  if (!linksRead.ok) throw new TimelineReadFailure(linksRead.failure);
  const links = linksRead.value;
  const linked = new Set(links.map((link) => textOf(link.person)).filter((person): person is string => person !== null));

  // S2: a person the user may not open is not returned, so the suggestion is not shown (and is not counted).
  const personIds = [...new Set(pending.map((one) => textOf(one.suggestedPerson)).filter((person): person is string => person !== null))];
  const people = await reader.listIn("person", "id", personIds, { fields: ["fullName", "organisation", "personType"] });
  if (!people.ok) throw new TimelineReadFailure(people.failure);
  const personById = new Map(people.value.map((person) => [person.id, person]));
  const passing = pending.filter((one) => {
    const person = textOf(one.suggestedPerson);
    return person !== null && personById.has(person) && !linked.has(person);
  });

  const cap = suggestionCap(links.length, links.filter((link) => textOf(link.role) === null).length);
  const rows = passing.slice(0, cap);
  return { rows, personById, more: passing.length > rows.length };
}

/**
 * The role a shown suggestion pre-fills for its person, or null when F-016 FR-015 would not allow it (a retired role, or one of
 * the wrong side). One read of the roles of the shown rows; the save door compares a kept row's role with this one.
 */
export async function prefilledRolesOf(
  reader: RegisterReader, rows: readonly StoredRecord[], personById: ReadonlyMap<string, StoredRecord>,
): Promise<Map<string, { id: string; name: string } | null>> {
  const prefilled = new Map<string, { id: string; name: string } | null>();
  if (rows.length === 0) return prefilled;
  const roleIds = [...new Set(rows.map((one) => textOf(one.suggestedValue)).filter((role): role is string => role !== null && UUID.test(role)))];
  const roles = await reader.listIn("role", "id", roleIds, { fields: ["name", "side", "active"], includeArchived: true });
  if (!roles.ok) throw new TimelineReadFailure(roles.failure);
  const roleById = new Map(roles.value.map((role) => [role.id, role]));
  for (const one of rows) {
    const person = personById.get(String(one.suggestedPerson))!;
    const role = roleById.get(String(one.suggestedValue));
    const allowed = role !== undefined && role.active !== false && role.side === (person.personType === "internal" ? "client" : "stakeholder");
    prefilled.set(one.id, allowed ? { id: role.id, name: textOf(role.name) ?? "Role" } : null);
  }
  return prefilled;
}

/** S4: the AI switch is on and neither capture field mode is off. */
async function settingsAllow(services: RegisterDoorServices, call: Pick<RegisterDoorCall, "claims" | "requestId">, token: string): Promise<boolean> {
  const store = services.access.gateway.forUser({ reference: call.claims.oid, token }, call.requestId);
  const people = await readAiFieldMode(store, "capture-item", "people");
  const roles = await readAiFieldMode(store, "capture-item", "roles");
  const aiSwitch = await readAiSwitch(store);
  if (people === "unavailable" || roles === "unavailable" || aiSwitch.kind === "unavailable") throw new SettingsUnavailable();
  return people === "suggest" && roles === "suggest" && aiSwitch.enabled;
}

export async function listRoleSuggestionsDoor(services: RegisterDoorServices, call: RegisterDoorCall & { route: { id?: string } }): Promise<RegisterDoorOutcome> {
  const id = call.route.id;
  if (id === undefined || !UUID.test(id)) return { kind: "problem", problem: { kind: "bad_request", field: "id" } };
  if ([...call.query.keys()].length > 0) return { kind: "problem", problem: { kind: "bad_request", field: [...call.query.keys()][0].slice(0, 60) } };
  const token = services.access.storeTokenFor(call.claims);
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader || token === undefined) return { kind: "problem", problem: { kind: "unavailable" } };
  const problemOf = (failure: ConnectorFailureResult): RegisterDoorOutcome => ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });
  try {
    // S1: a hidden, removed or missing interaction, and another user's draft, are the one 404 (the store hides a draft from others too).
    const read = await reader.readOne("interaction", id, ["status", "responsiblePerson", "state", "removal"]);
    if (!read.ok) return problemOf(read.failure);
    const row = read.value;
    if (row === undefined || isRemoved(row)) return notFound;
    const user = await reader.user();
    if (row.status === "draft" && row.responsiblePerson !== user.hubUserId) return notFound;
    if (row.status !== "draft") return { kind: "ok", body: { suggestions: [], more: false } };
    rememberDraftOwners(reader.request, [{ id: row.id, status: row.status, responsiblePerson: row.responsiblePerson }]);

    const shown = await shownRoleSuggestions(services, call, reader, token, id);
    return { kind: "ok", body: { suggestions: await suggestionBodies(reader, shown.rows, shown.personById), more: shown.more } };
  } catch (error) {
    if (error instanceof SettingsUnavailable) return { kind: "problem", problem: { kind: "unavailable" } };
    if (error instanceof TimelineReadFailure) return problemOf(error.failure);
    throw error;
  }
}

/** The draft's pending role suggestions as the user may read them, first by suggestion id. */
async function pendingSuggestions(reader: RegisterReader, interactionId: string): Promise<StoredRecord[]> {
  const read = await reader.listAll("ai-suggestion", { where: { targetRecord: `interaction:${interactionId}`, field: "roles" }, fields: ["suggestedPerson", "suggestedValue", "action"] }, PENDING_PAGES);
  if (!read.ok) throw new TimelineReadFailure(read.failure);
  return read.value.rows.filter((row) => (row.action ?? null) === null).sort((first, second) => (first.id < second.id ? -1 : first.id > second.id ? 1 : 0));
}

/** The reply rows: the person and the pre-filled role when F-016 FR-015 allows it for that person. */
async function suggestionBodies(reader: RegisterReader, shown: readonly StoredRecord[], personById: ReadonlyMap<string, StoredRecord>) {
  if (shown.length === 0) return [];
  const prefilled = await prefilledRolesOf(reader, shown, personById);
  const organisationIds = [...new Set([...personById.values()].map((person) => textOf(person.organisation)).filter((org): org is string => org !== null))];
  const organisations = await visibleReferencesOf(reader, organisationIds, newOrganisationCache());
  if (!organisations.ok) throw new TimelineReadFailure(organisations.failure);

  return shown.map((one) => {
    const person = personById.get(String(one.suggestedPerson))!;
    const internal = person.personType === "internal";
    const role = prefilled.get(one.id) ?? null;
    const organisationId = textOf(person.organisation);
    return {
      suggestionId: one.id,
      person: {
        id: person.id,
        displayName: textOf(person.fullName) ?? "",
        organisationName: organisationId === null ? null : organisations.value.get(organisationId)?.name ?? null,
        personType: internal ? "internal" : "external",
      },
      role: role === null ? null : { id: role.id, name: role.name, retired: false },
    };
  });
}
