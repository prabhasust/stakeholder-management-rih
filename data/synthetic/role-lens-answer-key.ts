// F-015 T010 (FR-019; SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06): the role lens answer key. For each case of FR-018 and
// each seeded user who tests it: the list each lens surface (LS-01 to LS-08, research R-04) must give for each role choice,
// the roles offered, the outcome of each save and confirm attempt, and both numbers of FR-018 item 8.
//
// It is worked out from the layout of the step and the rows of the records seed under the key's OWN reading of F-006's
// rule (access-answer-key.ts `userSeesRecord`) and of data-model.md sections 2 to 6. It never imports the hub's code
// (services/bff, packages/access-model), so it can be the oracle the hub is tested against. Written before the items.
// Test-only: never loaded by the hub or a mock.
//
// ASSUMPTION: a list's own order is `listed` as written here: interactions newest first (F-016 FR-001), every other type
// by item id. A test that finds the hub's order differs compares as a set and says so; it does not edit the key.
import { readFileSync } from "node:fs";
import { userSeesRecord } from "./access-answer-key";
import { rowIdOf } from "./hub-records";
import { PackCheckError } from "./local-interactions";
import { resolveTestUser } from "./register-items";
import { loadVolumeParameters, volumePersonKey, volumeRecordKey } from "./role-lens-volume";
import type { LaidLink, LaidInteraction, RoleLensLayout, SeedRow } from "./role-lens-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

export type Surface = "LS-01" | "LS-02" | "LS-03" | "LS-04" | "LS-05" | "LS-06" | "LS-07" | "LS-08";
export interface Choice { internalRole?: string; externalRole?: string }
export interface SurfaceResult {
  surface: Surface; subject: string | null; choice: Choice; listed: string[]; mustNotAppear: string[]; empty: boolean;
  removal?: "archived" | "soft-deleted"; more?: boolean; rollUpComplete?: boolean; tileCounts?: { commitments: number; issues: number; risks: number };
}
export interface Attempt {
  name: string; action: "save" | "confirm";
  rows?: Array<{ person: string; act: "keep-suggested" | "pick-role" | "remove" | "leave"; role?: string; suggestion?: string }>;
  aiSettings?: { peopleMode?: "off" | "suggest"; rolesMode?: "off" | "suggest"; aiSwitch?: "on" | "off" };
  result: "saved" | "confirmed" | "refused"; message: string | null; statusAfter?: "draft" | "confirmed";
  linksAfter?: Array<{ person: string; role: string; roleSource: "user" | "ai-confirmed" }>;
  suggestions?: Array<{ suggestion: string; shown: boolean; prefilledRole?: string | null; outcome: "accepted" | "edited" | "rejected" | null }>;
  mustNotAppear?: string[]; more?: boolean;
}
export interface KeyEntry {
  caseKey: string; fr018Item: number; user: string; step?: string; inMemory?: boolean;
  rolesOffered?: { internalRoles: string[]; externalRoles: string[] };
  surfaces?: SurfaceResult[]; attempts?: Attempt[];
  rolesSeenVersusLens?: { person: string; role: string; lensListed: number; rolesSeenCount: number };
  backends: Array<{ system: "SYS-006"; connectorTests: Array<{ test: string; expected: string }> }>;
}
export interface RoleLensAnswerKey { marker: string; packVersion: string; writtenBefore: "role-lens-items"; entries: KeyEntry[] }
export interface RoleLensKeyInputs {
  packVersion: string; layout: RoleLensLayout; users: readonly SeededHubUserEntry[];
  /**
   * The records seed rows of every item the pack holds before the role lens items, later features' included (F-033, F-035,
   * F-034). The layout places the cases on the earlier rows only, so no case moves; the key works out each list from all of
   * these, because the hub lists a later feature's record as it lists any other.
   */
  worldRows: readonly SeedRow[];
}

const MARKER = "SYNTHETIC TEST DATA - F-015 role lens answer key. Not for loading into the hub or a mock.";
export const CONFIRM_MISSING_ROLE = "Each person needs a role before you can confirm. Add the missing roles.";
const CONFIRM_HIDDEN_PEOPLE = "This interaction includes people you cannot see. Ask the record owner to make this change.";
const CONFIRM_NO_INTERNAL = "Add at least one person from your organisation before you confirm.";
const CONFIRM_NO_EXTERNAL = "Add at least one stakeholder before you confirm, or choose a type for internal meetings.";
const NOT_FOUND_FOR_OTHERS = "This interaction cannot be found.";
const INTERNAL_ONLY_TYPES: readonly string[] = ["internal"];
const MAX_LINKS = 39;

// ------------------------------------------------------------------------------------------------ the world

type RecordType = "interaction" | "commitment" | "issue" | "risk" | "document" | "position";
const TYPE_OF_SET: Record<string, RecordType> = {
  srih_interactions: "interaction", srih_commitments: "commitment", srih_issues: "issue", srih_risks: "risk", srih_documents: "document", srih_positions: "position",
};
const SET_OF_TYPE = Object.fromEntries(Object.entries(TYPE_OF_SET).map(([set, type]) => [type, set])) as Record<RecordType, string>;

interface Rec {
  id: string; itemId: string; type: RecordType; scope: string; sensitivity: Sensitivity; status: string | null; ownerId: string | null;
  occurredAt: string; removal: "archived" | "soft-deleted" | null; interactionType: string | null;
}
interface Person { id: string; itemId: string; scope: string; sensitivity: Sensitivity; internal: boolean; fullName: string; organisationId: string | null }
interface Link { recordId: string; personId: string; role: string | null; scope: string; sensitivity: Sensitivity; roleSource: string }
interface Role { id: string; name: string; side: "client" | "stakeholder"; active: boolean; order: number }
interface Suggestion { id: string; itemId: string; draftId: string; personId: string; roleName: string; action: string | null; number: number }

interface World {
  records: Rec[]; recordById: Map<string, Rec>; people: Map<string, Person>; links: Link[]; linksByRecord: Map<string, Link[]>; roles: Role[];
  organisationParent: Map<string, string | null>; suggestions: Suggestion[];
}

/** The same world with other links (RL-ROLE-CHANGE): the lookups are rebuilt so they never disagree with `links`. */
function withLinks(world: World, links: Link[]): World {
  const linksByRecord = new Map<string, Link[]>();
  for (const link of links) linksByRecord.set(link.recordId, [...(linksByRecord.get(link.recordId) ?? []), link]);
  return { ...world, links, linksByRecord };
}

const form = (row: SeedRow) => row.mockSeedForm;
const entitySetOf = (row: SeedRow) => String(form(row)["@srih.entitySet"] ?? "");
const lower = (id: unknown) => String(id ?? "").toLowerCase();

function buildWorld(layout: RoleLensLayout, worldRows: readonly SeedRow[]): World {
  const rows = worldRows.filter((row) => !row.itemId.startsWith("FAULT-"));
  const roles: Role[] = rows.filter((row) => entitySetOf(row) === "srih_roles").map((row) => ({
    id: lower(rowIdOf(form(row))), name: String(form(row).srih_name), side: form(row).srih_side === "client" ? "client" : "stakeholder",
    active: form(row).srih_active !== false, order: Number(form(row).srih_order ?? 0),
  }));
  roles.push({ id: lower(layout.newRole.id), name: layout.newRole.name, side: "client", active: true, order: layout.plan.placeholderClientRole.order });
  const roleName = new Map(roles.map((role) => [role.id, role.name]));

  const records: Rec[] = rows.filter((row) => TYPE_OF_SET[entitySetOf(row)] !== undefined).map((row) => ({
    id: lower(rowIdOf(form(row))), itemId: row.itemId, type: TYPE_OF_SET[entitySetOf(row)], scope: row.scope, sensitivity: row.sensitivity,
    status: (form(row).srih_status as string | undefined) ?? null, ownerId: lower(form(row)._srih_responsibleperson_value) || null,
    // An interaction is removed through `srih_removal`; any other record is archived when its row is inactive (statecode 1), and
    // the hub's lists leave an archived record out unless asked (F-013 "Show archived"), as F-014's linked lists do.
    occurredAt: String(form(row).srih_occurredat ?? ""),
    removal: (form(row).srih_removal as Rec["removal"] | undefined) ?? (TYPE_OF_SET[entitySetOf(row)] !== "interaction" && form(row).statecode === 1 ? "archived" : null),
    interactionType: (form(row).srih_interactiontype as string | undefined) ?? null,
  }));
  // An archived or soft-deleted row is kept (LS-05 lists it); every other list leaves it out through `removal`.
  for (const interaction of layout.interactions) {
    records.push({
      id: lower(interaction.id), itemId: interaction.itemId, type: "interaction", scope: "network", sensitivity: "general", status: interaction.plan.status,
      ownerId: lower(interaction.owner.hubUserId), occurredAt: `${isoOf(interaction.plan.daysBeforeT)}T${interaction.plan.time}`, removal: null, interactionType: interaction.plan.type,
    });
  }

  const people = new Map<string, Person>();
  for (const row of rows.filter((candidate) => entitySetOf(candidate) === "contacts")) {
    const id = lower(rowIdOf(form(row)));
    people.set(id, {
      id, itemId: row.itemId, scope: row.scope, sensitivity: row.sensitivity, internal: form(row).srih_persontype === "internal", fullName: String(form(row).fullname ?? ""),
      organisationId: lower(form(row)._parentcustomerid_value) || null,
    });
  }
  const organisationParent = new Map<string, string | null>();
  for (const row of rows.filter((candidate) => entitySetOf(candidate) === "accounts")) organisationParent.set(lower(rowIdOf(form(row))), lower(form(row)._parentaccountid_value) || null);

  const links: Link[] = rows.filter((row) => entitySetOf(row) === "srih_links" && form(row).statecode !== 1).map((row) => ({
    recordId: lower(form(row)._srih_artefact_value), personId: lower(form(row)._srih_person_value), role: form(row)._srih_role_value ? roleName.get(lower(form(row)._srih_role_value)) ?? null : null,
    scope: row.scope, sensitivity: row.sensitivity, roleSource: String(form(row).srih_rolesource ?? "user"),
  }));
  // The plan may name a role by a stand-in ("client" is the Distributor role); the role a link holds is the one its role id names.
  for (const link of layout.links) links.push(laidLink(link, link.roleId === null ? null : roleName.get(lower(link.roleId)) ?? null));
  const suggestions: Suggestion[] = layout.suggestions.map((one) => ({
    id: lower(one.id), itemId: one.itemId, draftId: lower(one.interactionId), personId: lower(one.personId), roleName: one.roleName, action: one.action, number: one.number,
  }));
  return withLinks({ records, recordById: new Map(records.map((record) => [record.id, record])), people, links, linksByRecord: new Map(), roles, organisationParent, suggestions }, links);
}

const laidLink = (link: LaidLink, role: string | null): Link => ({
  recordId: lower(link.recordId), personId: lower(link.personId), role, scope: link.scope, sensitivity: link.sensitivity, roleSource: link.roleSource,
});

const isoOf = (daysBeforeT: number) => new Date(Date.parse("2026-12-01T00:00:00Z") - daysBeforeT * 86_400_000).toISOString().slice(0, 10);

// ------------------------------------------------------------------------------------------ what a user may open

class Reader {
  constructor(private readonly world: World, readonly profile: string, readonly user: SeededHubUserEntry | null) {}
  /** A reader that sees everything: used only to work out what the lens WOULD list, so `mustNotAppear` can name what is held back. */
  static everything(world: World): Reader { return new Reader(world, "everything", null); }
  private sees(kind: string, scope: string, sensitivity: Sensitivity) { return this.user === null || userSeesRecord(this.user, kind, scope, sensitivity); }
  get userId() { return this.user ? lower(this.user.hubUserId) : ""; }
  mayOpenRecord(record: Rec): boolean {
    if (record.type === "interaction" && record.status === "draft" && this.user !== null && record.ownerId !== this.userId) return false;
    return this.sees(SET_OF_TYPE[record.type], record.scope, record.sensitivity);
  }
  mayOpenPerson(person: Person) { return this.sees("contacts", person.scope, person.sensitivity); }
  mayOpenLink(link: Link) {
    const record = this.world.recordById.get(link.recordId);
    const person = this.world.people.get(link.personId);
    // RS-03: a link is as strict as both its ends, so a link to a person the reader may not open is not theirs to open either,
    // even where a seeded link row carries only the record's scope (PACK-LNK-7140 and the like).
    return this.sees("srih_links", link.scope, link.sensitivity) && (record === undefined || this.mayOpenRecord(record)) && (person === undefined || this.mayOpenPerson(person));
  }
  linksOf(record: Rec): Link[] { return (this.world.linksByRecord.get(record.id) ?? []).filter((link) => this.mayOpenLink(link)); }
  /** I-LENS-1: both groups, each satisfied by some link the reader may open; two links may satisfy the two groups. */
  matches(record: Rec, choice: Choice): boolean {
    const held = new Set(this.linksOf(record).map((link) => link.role));
    return (choice.internalRole === undefined || held.has(choice.internalRole)) && (choice.externalRole === undefined || held.has(choice.externalRole));
  }
}

// ------------------------------------------------------------------------------------------------ surfaces

const byItemId = (first: Rec, second: Rec) => first.itemId.localeCompare(second.itemId);
const newestFirst = (first: Rec, second: Rec) => second.occurredAt.localeCompare(first.occurredAt) || first.itemId.localeCompare(second.itemId);

interface Engine { world: World; layout: RoleLensLayout; reader: (profile: string) => Reader }

function organisationsBelow(world: World, organisationId: string): Set<string> {
  const below = new Set([organisationId]);
  for (let grew = true; grew;) {
    grew = false;
    for (const [id, parent] of world.organisationParent) if (parent && below.has(parent) && !below.has(id)) { below.add(id); grew = true; }
  }
  return below;
}

/** The records of one surface before the lens, for the one reader (`all` when the reader sees everything). */
function candidates(engine: Engine, reader: Reader, surface: Surface, subjectPersonIds: Set<string>, removal?: "archived" | "soft-deleted"): Rec[] {
  const { world } = engine;
  const linkedToSubject = (record: Rec) => (world.linksByRecord.get(record.id) ?? []).some((link) => subjectPersonIds.has(link.personId) && reader.mayOpenLink(link));
  const live = (record: Rec) => record.removal === null && reader.mayOpenRecord(record);
  switch (surface) {
    case "LS-01": case "LS-03": return world.records.filter((record) => ["commitment", "issue", "risk", "document"].includes(record.type) && live(record) && linkedToSubject(record)).sort(byItemId);
    case "LS-02": case "LS-04": return world.records.filter((record) => record.type === "interaction" && live(record) && linkedToSubject(record)).sort(newestFirst);
    case "LS-05": return world.records.filter((record) => record.type === "interaction" && record.removal === removal && reader.mayOpenRecord(record)).sort(newestFirst);
    case "LS-06": return world.records.filter((record) => record.type === "issue" && live(record)).sort(byItemId);
    case "LS-07": return world.records.filter((record) => record.type === "commitment" && live(record)).sort(byItemId);
    default: return world.records.filter((record) => record.type === "interaction" && live(record)).sort(newestFirst);
  }
}

function surfaceOf(engine: Engine, profile: string, surface: Surface, subject: Person | null, organisation: boolean, choice: Choice, removal?: "archived" | "soft-deleted"): SurfaceResult {
  const reader = engine.reader(profile);
  const everyone = Reader.everything(engine.world);
  const subjectIds = new Set<string>();
  if (subject && organisation) {
    const below = organisationsBelow(engine.world, subject.organisationId ?? "");
    for (const person of engine.world.people.values()) if (person.organisationId && below.has(person.organisationId)) subjectIds.add(person.id);
  } else if (subject) subjectIds.add(subject.id);
  const resolved: Choice = { ...(choice.internalRole ? { internalRole: choice.internalRole } : {}), ...(choice.externalRole ? { externalRole: choice.externalRole } : {}) };
  const listed = candidates(engine, reader, surface, subjectIds, removal).filter((record) => reader.matches(record, resolved));
  const wouldList = candidates(engine, everyone, surface, subjectIds, removal).filter((record) => everyone.matches(record, resolved));
  const held = new Set(listed.map((record) => record.id));
  const result: SurfaceResult = {
    surface, subject: subject?.itemId ?? null, choice: resolved, listed: listed.map((record) => record.itemId),
    mustNotAppear: wouldList.filter((record) => !held.has(record.id)).map((record) => record.itemId), empty: listed.length === 0,
  };
  if (removal) result.removal = removal;
  if (surface === "LS-01" || surface === "LS-03") {
    const count = (type: RecordType) => listed.filter((record) => record.type === type).length;
    result.tileCounts = { commitments: count("commitment"), issues: count("issue"), risks: count("risk") };
  }
  return result;
}

function choicesOf(layout: RoleLensLayout, extra: Choice[] = []): Choice[] {
  const { singleRoles, clientRoles, pair } = layout.plan.choices;
  return [{}, ...singleRoles.map((externalRole) => ({ externalRole })), ...clientRoles.map((internalRole) => ({ internalRole })), pair, ...extra];
}

// ------------------------------------------------------------------------------------------------ roles offered

function rolesOffered(world: World, reader: Reader, chosen: Choice, roles: readonly Role[] = world.roles): { internalRoles: string[]; externalRoles: string[] } {
  const heldByOpenLink = new Set(world.links.filter((link) => reader.mayOpenLink(link)).map((link) => link.role));
  const side = (wanted: Role["side"], chosenName: string | undefined) => {
    const ofSide = roles.filter((role) => role.side === wanted);
    const active = ofSide.filter((role) => role.active).sort((first, second) => first.order - second.order);
    const retired = ofSide.filter((role) => !role.active && (heldByOpenLink.has(role.name) || role.name === chosenName)).sort((first, second) => first.order - second.order);
    return [...active, ...retired].map((role) => role.name);
  };
  return { internalRoles: side("client", chosen.internalRole), externalRoles: side("stakeholder", chosen.externalRole) };
}

// ------------------------------------------------------------------------------------------------ drafts

interface DraftView {
  caseKey: string; fr018Item: number; owner: string; ownerId: string; record: Rec; links: Link[]; suggestions: Suggestion[]; plannedConfirm?: string;
}

const nameOfPerson = (world: World, id: string) => world.people.get(id)?.fullName ?? "";

/** Data-model section 2, S1 to S5: the pending role suggestions the owner is shown. */
function shownSuggestions(world: World, reader: Reader, draft: DraftView, settings: { people: boolean; roles: boolean; ai: boolean }, linkCount: number, linksWithoutRole: number) {
  const pending = draft.suggestions.filter((one) => one.action === null).sort((first, second) => first.number - second.number);
  const passing = settings.people && settings.roles && settings.ai ? pending.filter((one) => {
    const person = world.people.get(one.personId);
    // S2: the owner may open the person. S3: the draft has no link for that person yet.
    return person !== undefined && reader.mayOpenPerson(person) && !draft.links.some((link) => link.personId === one.personId);
  }) : [];
  const cap = Math.max(0, Math.floor((MAX_LINKS - linkCount - linksWithoutRole) / 2));
  return { shown: passing.slice(0, cap), more: passing.length > cap, passing };
}

/** The role a shown suggestion pre-fills: only a role F-016 FR-015 allows for that person (right side, not retired). */
function prefill(world: World, one: Suggestion): string | null {
  const person = world.people.get(one.personId);
  const role = world.roles.find((candidate) => candidate.name === one.roleName);
  if (!person || !role || !role.active) return null;
  return role.side === (person.internal ? "client" : "stakeholder") ? role.name : null;
}

function confirmAttempt(world: World, reader: Reader, draft: DraftView): Attempt {
  const links = draft.links;
  const visible = links.filter((link) => reader.mayOpenLink(link));
  const hidden = links.filter((link) => !reader.mayOpenLink(link));
  const { shown } = shownSuggestions(world, reader, draft, { people: true, roles: true, ai: true }, visible.length, visible.filter((link) => link.role === null).length);
  const hiddenNames = hidden.map((link) => nameOfPerson(world, link.personId)).filter((name) => name !== "");
  const base = { name: "confirm by the owner", action: "confirm" as const, mustNotAppear: hiddenNames };
  const refused = (message: string): Attempt => ({ ...base, result: "refused", message, statusAfter: "draft", linksAfter: [] });
  if (visible.some((link) => link.role === null) || shown.length > 0 || hidden.some((link) => link.role === null)) return refused(CONFIRM_MISSING_ROLE);
  if (hidden.length > 0) return refused(CONFIRM_HIDDEN_PEOPLE);
  const kinds = visible.map((link) => world.people.get(link.personId)?.internal ?? false);
  if (!kinds.some(Boolean)) return refused(CONFIRM_NO_INTERNAL);
  if (!kinds.some((internal) => !internal) && !INTERNAL_ONLY_TYPES.includes(draft.record.interactionType ?? "")) return refused(CONFIRM_NO_EXTERNAL);
  return { ...base, result: "confirmed", message: null, statusAfter: "confirmed" };
}

function otherUserAttempt(draft: DraftView): Attempt {
  return { name: "confirm by a user who does not own the draft", action: "confirm", result: "refused", message: NOT_FOUND_FOR_OTHERS, statusAfter: "draft", linksAfter: [], mustNotAppear: [draft.record.itemId] };
}

/** One save in which each pending row gets the act the plan names; refused while a shown row is left (suggestion_not_decided). */
function saveAttempt(world: World, reader: Reader, draft: DraftView, acts: Array<"keep-suggested" | "pick-role" | "remove" | "leave">, pickedRoles: string[], name: string): Attempt {
  const visible = draft.links.filter((link) => reader.mayOpenLink(link));
  const { shown } = shownSuggestions(world, reader, draft, { people: true, roles: true, ai: true }, visible.length, visible.filter((link) => link.role === null).length);
  const rows = shown.map((one, at) => ({ person: world.people.get(one.personId)!.itemId, act: acts[at] ?? "leave", ...(acts[at] === "pick-role" ? { role: pickedRoles[at] } : {}), suggestion: one.itemId }));
  const left = rows.filter((row) => row.act === "leave");
  const suggestions = shown.map((one, at) => ({
    suggestion: one.itemId, shown: true, prefilledRole: prefill(world, one),
    outcome: (({ "keep-suggested": "accepted", "pick-role": "edited", remove: "rejected", leave: null }) as const)[rows[at].act],
  }));
  if (left.length > 0) {
    const names = left.map((row) => nameOfPerson(world, [...world.people.values()].find((person) => person.itemId === row.person)!.id));
    return { name, action: "save", rows, result: "refused", message: `Every person needs a role. Choose a role or remove: ${names.join(", ")}.`, statusAfter: "draft", linksAfter: [], suggestions: suggestions.map((one) => ({ ...one, outcome: null })) };
  }
  const linksAfter = rows.flatMap((row, at) => {
    if (row.act === "remove") return [];
    const one = shown[at];
    return [{ person: row.person, role: row.act === "pick-role" ? row.role! : one.roleName, roleSource: row.act === "keep-suggested" ? "ai-confirmed" as const : "user" as const }];
  });
  return { name, action: "save", rows, result: "saved", message: null, statusAfter: "draft", linksAfter, suggestions };
}

// ------------------------------------------------------------------------------------------------ the entries

const connectorTestFor = (name: string, expected: string) => ({ test: name, expected });
const SYS = (tests: Array<{ test: string; expected: string }> = []) => [{ system: "SYS-006" as const, connectorTests: tests }];

export function createRoleLensAnswerKey(inputs: RoleLensKeyInputs): RoleLensAnswerKey {
  const { layout } = inputs;
  const world = buildWorld(layout, inputs.worldRows);
  const usersById = new Map(inputs.users.map((user) => [lower(user.hubUserId), user]));
  const profileIdOf = (profile: string) => lower(resolveTestUser(profile, layout.inputs.users, { testUserProfiles: layout.inputs.profiles }).hubUserId);
  const profileUser = (profile: string): SeededHubUserEntry => {
    const found = usersById.get(profileIdOf(profile));
    if (!found) throw new PackCheckError(`role-lens-key-unknown-profile ${profile}`);
    return found;
  };
  const readers = new Map<string, Reader>();
  const reader = (profile: string) => readers.get(profile) ?? (readers.set(profile, new Reader(world, profile, profileUser(profile))), readers.get(profile)!);
  const engine: Engine = { world, layout, reader };
  const person = (slot: string): Person => {
    const found = slot === "internal" ? [...world.people.values()].find((candidate) => candidate.id === lower(layout.internalPersonId)) : world.people.get(lower(layout.people[slot]?.id));
    if (!found) throw new PackCheckError(`role-lens-key-unknown-person ${slot}`);
    return found;
  };
  const entries: KeyEntry[] = [];
  const add = (entry: KeyEntry) => { entries.push(entry); };
  /** Person pages (LS-01, LS-02), the organisation pages of the same people when asked (LS-03, LS-04), and the lists with no subject (LS-06 to LS-08). */
  const lists = (profile: string, subjects: string[], surfaces: Surface[], choices: Choice[], organisationSurfaces = false): SurfaceResult[] => {
    const out: SurfaceResult[] = [];
    for (const choice of choices) {
      for (const slot of subjects) {
        const subject = person(slot);
        for (const surface of surfaces.filter((candidate) => candidate === "LS-01" || candidate === "LS-02")) out.push(surfaceOf(engine, profile, surface, subject, false, choice));
        if (organisationSurfaces && subject.organisationId) {
          for (const surface of ["LS-03", "LS-04"] as const) out.push(surfaceOf(engine, profile, surface, subject, true, choice));
        }
      }
      for (const surface of surfaces.filter((candidate) => ["LS-06", "LS-07", "LS-08"].includes(candidate))) out.push(surfaceOf(engine, profile, surface, null, false, choice));
    }
    return out;
  };
  const all = choicesOf(layout);
  const choiceSingle = (name: string, side: "externalRole" | "internalRole"): Choice => ({ [side]: name });

  // FR-018 items 1 to 5, 8, 9, 10: links added to existing records.
  for (const one of layout.cases) {
    const planned = layout.plan.addedLinks.find((entry) => entry.caseKey === one.caseKey)!;
    const slots = [...new Set([...(planned.links ?? []).map((link) => link.person), ...(planned.personRoles ?? []).map((link) => link.person), ...(planned.recordLinks ?? []).map((link) => link.person)])]
      .filter((slot) => slot !== "internal");
    const subjects = slots.length > 0 ? slots : ["NG0"];
    const surfaceSet: Surface[] = ["LS-01", "LS-02"];
    const listsFor: Record<string, Surface[]> = {
      "RL-ROLES-ON-TYPES": ["LS-06", "LS-07"], "RL-NO-LINK": ["LS-06", "LS-07"], "RL-MIXED-TYPE": ["LS-07"], "RL-SCOPE-SPREAD": ["LS-08"], "RL-TWO-ROLES-MEETING": ["LS-08"], "RL-HIDDEN-ONLY-LINK": ["LS-08"],
    };
    const profiles = one.caseKey === "RL-SCOPE-SPREAD" ? ["network-cleared", "retail-cleared"] : one.caseKey === "RL-HIDDEN-ONLY-LINK" ? ["network-cleared", "retail-cleared"] : ["network-cleared"];
    for (const profile of profiles) {
      const reachable = subjects.filter((slot) => reader(profile).mayOpenPerson(person(slot)));
      const choices = one.caseKey === "RL-RETIRED-ROLE" ? [...all, choiceSingle(layout.plan.retiredRoleName, "externalRole")] : all;
      const surfaces = lists(profile, reachable, [...surfaceSet, ...(listsFor[one.caseKey] ?? [])], choices, one.caseKey === "RL-ROLES-ON-TYPES");
      const entry: KeyEntry = { caseKey: one.caseKey, fr018Item: one.fr018Item, user: profile, surfaces, backends: SYS([connectorTestFor("read the case's links as this user", `${one.links.length} links added, each as strict as its record and person`)]) };
      if (["RL-ROLES-ON-TYPES", "RL-CLIENT-ROLES", "RL-RETIRED-ROLE", "RL-HIDDEN-ONLY-LINK"].includes(one.caseKey)) entry.rolesOffered = rolesOffered(world, reader(profile), {});
      if (one.caseKey === "RL-ROLES-SEEN-DIFF") {
        const subject = person(planned.subjectPerson!);
        const lens = surfaceOf(engine, profile, "LS-02", subject, false, { externalRole: planned.role! });
        // Roles seen counts the person's own links on confirmed interactions; the lens lists records where ANYONE held the role.
        const own = world.links.filter((link) => link.personId === subject.id && link.role === planned.role
          && world.records.some((record) => record.id === link.recordId && record.status === "confirmed" && record.removal === null && reader(profile).mayOpenRecord(record) && reader(profile).mayOpenLink(link)));
        entry.surfaces = [...surfaces, lens];
        entry.rolesSeenVersusLens = { person: subject.itemId, role: planned.role!, lensListed: lens.listed.length, rolesSeenCount: own.length };
      }
      add(entry);
    }
  }

  // LS-05: the removed lists. A soft-deleted interaction is the S&E Lead's to see and an archived one the Data Steward's (F-016 FR-035).
  for (const [profile, removal] of [["se-lead", "soft-deleted"], ["data-steward", "archived"]] as const) {
    add({
      caseKey: "RL-ROLES-ON-TYPES", fr018Item: 1, user: profile, backends: SYS(),
      surfaces: all.map((choice) => surfaceOf(engine, profile, "LS-05", null, false, choice, removal)),
    });
  }

  // FR-018 item 2: the people who hold two or more roles across their history (at least 4 in the Local pack).
  const multi = [...world.people.values()].filter((candidate) => !candidate.internal
    && new Set(world.links.filter((link) => link.personId === candidate.id && link.role !== null && layout.plan.choices.singleRoles.includes(link.role)).map((link) => link.role)).size >= 2);
  if (multi.length < 4) throw new PackCheckError(`role-lens-too-few-multi-role-people ${multi.length}`);
  add({
    caseKey: "RL-MULTI-ROLE-PEOPLE", fr018Item: 2, user: "network-cleared", backends: SYS(),
    surfaces: multi.filter((candidate) => reader("network-cleared").mayOpenPerson(candidate)).map((candidate) => surfaceOf(engine, "network-cleared", "LS-02", candidate, false, {})),
  });

  // FR-018 items 6 and 7: drafts. Each has a confirm attempt; the captured ones have save attempts.
  const draftOf = (caseKey: string, fr018Item: number, interaction: LaidInteraction): DraftView => ({
    caseKey, fr018Item, owner: interaction.plan.owner, ownerId: lower(interaction.owner.hubUserId), record: world.records.find((record) => record.id === lower(interaction.id))!,
    links: world.links.filter((link) => link.recordId === lower(interaction.id)), suggestions: world.suggestions.filter((one) => one.draftId === lower(interaction.id)),
  });
  for (const interaction of layout.interactions) {
    const draft = draftOf(interaction.plan.key, interaction.plan.fr018Item, interaction);
    const owner = reader(draft.owner);
    const attempts: Attempt[] = [];
    const hiddenWithoutRole = draft.links.filter((link) => !owner.mayOpenLink(link) && link.role === null).length;
    if (interaction.plan.status === "draft") attempts.push(confirmAttempt(world, owner, draft));
    const shown = shownSuggestions(world, owner, draft, { people: true, roles: true, ai: true }, draft.links.filter((link) => owner.mayOpenLink(link)).length, 0);
    const suggestionRows = draft.suggestions.map((one) => ({
      suggestion: one.itemId, shown: shown.shown.includes(one), prefilledRole: shown.shown.includes(one) ? prefill(world, one) : null, outcome: (one.action as "accepted" | "edited" | "rejected" | null),
    }));
    if (draft.suggestions.length > 0) attempts.push({ name: "read of the suggestions by the owner", action: "save", result: "saved", message: null, statusAfter: interaction.plan.status, suggestions: suggestionRows, more: shown.more, mustNotAppear: suggestionRows.filter((row) => !row.shown).flatMap((row) => {
      const hidden = draft.suggestions.find((one) => one.itemId === row.suggestion)!;
      const hiddenPerson = world.people.get(hidden.personId)!;
      return owner.mayOpenPerson(hiddenPerson) ? [] : [hiddenPerson.fullName];
    }) });
    if (interaction.plan.key === "RL-CAPTURE-ACTIONS") {
      attempts.push(saveAttempt(world, owner, draft, ["keep-suggested", "pick-role", "remove", "leave"], ["", "Regulator"], "save with one suggestion left"));
      attempts.push(saveAttempt(world, owner, draft, ["keep-suggested", "pick-role", "remove", "pick-role"], ["", "Regulator", "", "Customer / developer"], "save with every suggestion decided"));
    }
    if (interaction.plan.key === "RL-CAPTURE-TWO-ROLES") attempts.push(saveAttempt(world, owner, draft, ["keep-suggested", "keep-suggested", "pick-role"], ["", "", "Owner"], "save keeping both roles of one person"));
    if (interaction.plan.key === "RL-CAPTURE-NOT-ALLOWED") attempts.push(saveAttempt(world, owner, draft, ["pick-role", "remove"], ["Owner"], "save changing the retired role and removing the wrong-side one"));
    add({
      caseKey: interaction.plan.key, fr018Item: interaction.plan.fr018Item, user: draft.owner, attempts,
      backends: SYS([connectorTestFor("hasHiddenLinks as the owner", `{hidden: ${draft.links.filter((link) => !owner.mayOpenLink(link)).length > 0}, hiddenWithoutRole: ${hiddenWithoutRole > 0}}`)]),
    });
  }
  // The same drafts read as a reader who may open the interaction but not the suggested person (RL-CAPTURE-OUTCOME-HIDDEN).
  const outcome = layout.interactions.find((interaction) => interaction.plan.key === "RL-CAPTURE-OUTCOME-HIDDEN")!;
  {
    const viewer = reader("network-general");
    const record = world.records.find((candidate) => candidate.id === lower(outcome.id))!;
    const links = viewer.linksOf(record);
    const hiddenPerson = outcome.links.map((link) => world.people.get(lower(link.personId))!).find((candidate) => !candidate.internal)!;
    add({
      caseKey: "RL-CAPTURE-OUTCOME-HIDDEN", fr018Item: 7, user: "network-general", backends: SYS(),
      surfaces: [surfaceOf(engine, "network-general", "LS-08", null, false, { externalRole: "Owner" })],
      attempts: [{ name: "read of the interaction by a reader cleared to general only", action: "save", result: "refused", message: NOT_FOUND_FOR_OTHERS, statusAfter: "confirmed",
        linksAfter: [], suggestions: outcome.suggestions.map((one) => ({ suggestion: one.itemId, shown: false, prefilledRole: null, outcome: null })),
        mustNotAppear: [hiddenPerson.fullName, hiddenPerson.itemId, `${links.length + 1} people`] }],
    });
  }

  // F-016's reused drafts, with a new entry and no new item (FR-018 last paragraph).
  const interactionPlan = JSON.parse(readFileSync("data/synthetic/config/interaction-plan.json", "utf8")) as { interactions: Array<{ key: string; subject: string; owner: string }> };
  for (const reused of layout.plan.reusedDrafts) {
    const planned = interactionPlan.interactions.find((entry) => entry.key === reused.interactionPlanKey);
    if (!planned) throw new PackCheckError(`role-lens-key-unknown-reused-draft ${reused.interactionPlanKey}`);
    const row = layout.inputs.rows.find((candidate) => entitySetOf(candidate) === "srih_interactions" && form(candidate).srih_subject === planned.subject);
    if (!row) throw new PackCheckError(`role-lens-key-reused-draft-not-in-seed ${reused.interactionPlanKey}`);
    const record = world.records.find((candidate) => candidate.id === lower(rowIdOf(form(row))))!;
    const draft: DraftView = { caseKey: reused.caseKey, fr018Item: 6, owner: "", ownerId: record.ownerId ?? "", record, links: world.links.filter((link) => link.recordId === record.id), suggestions: [], plannedConfirm: reused.confirm };
    const asOwner = [...usersById.values()].find((user) => lower(user.hubUserId) === record.ownerId);
    const ownerProfile = ["network-cleared", "network-cleared-2"].find((profile) => profileIdOf(profile) === record.ownerId) ?? planned.owner;
    if (!asOwner) throw new PackCheckError(`role-lens-key-reused-draft-owner ${reused.caseKey}`);
    const attempt = reused.confirm === "not-found-for-others" ? otherUserAttempt(draft) : confirmAttempt(world, reader(ownerProfile), draft);
    const expected = ({ "refused-missing-role": CONFIRM_MISSING_ROLE, "refused-no-external": CONFIRM_NO_EXTERNAL, confirmed: null, "not-found-for-others": NOT_FOUND_FOR_OTHERS } as Record<string, string | null>)[reused.confirm];
    if (attempt.message !== expected) throw new PackCheckError(`role-lens-key-reused-draft-outcome ${reused.caseKey}: worked out ${attempt.message}, plan says ${reused.confirm}`);
    add({ caseKey: reused.caseKey, fr018Item: 6, user: reused.confirm === "not-found-for-others" ? "network-cleared" : ownerProfile, attempts: [attempt], backends: SYS() });
  }

  // Cases beyond the FR-018 items (T010): role administration, a role change, the settings, the cap and the volume cases.
  addExtraCases(engine, add, reader, person);
  return { marker: MARKER, packVersion: inputs.packVersion, writtenBefore: "role-lens-items", entries };
}

function addExtraCases(engine: Engine, add: (entry: KeyEntry) => void, reader: (profile: string) => Reader, person: (slot: string) => Person): void {
  const { world, layout } = engine;
  const { roleAdmin, suggestionCap, volume } = layout.plan;
  const asNetwork = reader("network-cleared");
  // F-034 data-model section 1: a new value of an ordered list gets the highest order of the list plus 1 (at most 1000), so
  // it goes last. The list is every role, of both sides and retired ones too; so once retired, the added role sits after
  // every other retired role.
  const addedRoleOrder = Math.min(1000, Math.max(0, ...world.roles.map((role) => role.order)) + 1);

  // RL-ROLE-ADMIN: a role added, renamed and retired through F-014's role administration while it is chosen.
  const trial = (name: string, active: boolean): Role => ({ id: "trial", name, side: "stakeholder", active, order: addedRoleOrder });
  const steps: Array<{ step: string; roles: Role[]; chosen: Choice }> = [
    { step: "before", roles: world.roles, chosen: {} },
    { step: "added", roles: [...world.roles, trial(roleAdmin.addedRole, true)], chosen: { externalRole: roleAdmin.addedRole } },
    { step: "renamed", roles: [...world.roles, trial(roleAdmin.renamedTo, true)], chosen: { externalRole: roleAdmin.renamedTo } },
    { step: "retired", roles: [...world.roles, trial(roleAdmin.renamedTo, false)], chosen: { externalRole: roleAdmin.renamedTo } },
  ];
  for (const one of steps) {
    add({ caseKey: "RL-ROLE-ADMIN", fr018Item: 3, user: "network-cleared", step: one.step, rolesOffered: rolesOffered(world, asNetwork, one.chosen, one.roles), backends: SYS() });
  }

  // RL-ROLE-CHANGE: the Regulator link of the item 8 meeting is changed to Owner; the lens and Roles seen follow.
  const diff = layout.plan.addedLinks.find((entry) => entry.caseKey === "RL-ROLES-SEEN-DIFF")!;
  const before = surfaceOf(engine, "network-cleared", "LS-02", person("NG0"), false, { externalRole: "Regulator" });
  const caseRecord = layout.cases.find((one) => one.caseKey === "RL-ROLES-SEEN-DIFF")!.records[0];
  const changed = withLinks(world, world.links.map((link) => (link.recordId === lower(caseRecord.id) && link.role === "Regulator" ? { ...link, role: "Owner" } : link)));
  const afterEngine: Engine = { ...engine, world: changed, reader: (profile) => new Reader(changed, profile, engine.reader(profile).user) };
  const after = surfaceOf(afterEngine, "network-cleared", "LS-02", person("NG0"), false, { externalRole: "Regulator" });
  add({ caseKey: "RL-ROLE-CHANGE", fr018Item: 8, user: "network-cleared", step: "before", surfaces: [before], backends: SYS() });
  add({ caseKey: "RL-ROLE-CHANGE", fr018Item: 8, user: "network-cleared", step: "after", surfaces: [after], backends: SYS() });

  // RL-SETTINGS-TOGGLE: the field modes and the AI switch change which suggestions are shown (data-model section 2, S4).
  const twoRoles = layout.interactions.find((interaction) => interaction.plan.key === "RL-CAPTURE-TWO-ROLES")!;
  const draft: DraftView = {
    caseKey: "RL-SETTINGS-TOGGLE", fr018Item: 7, owner: twoRoles.plan.owner, ownerId: lower(twoRoles.owner.hubUserId), record: world.records.find((record) => record.id === lower(twoRoles.id))!,
    links: world.links.filter((link) => link.recordId === lower(twoRoles.id)), suggestions: world.suggestions.filter((one) => one.draftId === lower(twoRoles.id)),
  };
  const owner = reader(draft.owner);
  const readWith = (name: string, aiSettings: Attempt["aiSettings"], settings: { people: boolean; roles: boolean; ai: boolean }): Attempt => {
    const shown = shownSuggestions(world, owner, draft, settings, draft.links.length, 0);
    return {
      name, action: "save", aiSettings, result: "saved", message: null, statusAfter: "draft", more: shown.more,
      suggestions: draft.suggestions.map((one) => ({ suggestion: one.itemId, shown: shown.shown.includes(one), prefilledRole: shown.shown.includes(one) ? prefill(world, one) : null, outcome: null })),
    };
  };
  add({
    caseKey: "RL-SETTINGS-TOGGLE", fr018Item: 7, user: draft.owner, backends: SYS(), attempts: [
      readWith("people mode off", { peopleMode: "off" }, { people: false, roles: true, ai: true }),
      readWith("roles mode off", { rolesMode: "off" }, { people: true, roles: false, ai: true }),
      readWith("AI switch off", { aiSwitch: "off" }, { people: true, roles: true, ai: false }),
      readWith("everything on again", { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" }, { people: true, roles: true, ai: true }),
    ],
  });

  // RL-SUGGEST-CAP: 25 pending rows with one internal link show 19 and say there are more; after a save keeping 19, 6 are shown.
  const cap = (links: number) => Math.max(0, Math.floor((MAX_LINKS - links) / 2));
  const shownFirst = Math.min(suggestionCap.pendingRows, cap(suggestionCap.internalLinks));
  const shownAfter = Math.min(suggestionCap.pendingRows - shownFirst, cap(suggestionCap.internalLinks + shownFirst));
  const rowKey = (index: number) => `CAP-SUG-${String(index + 1).padStart(2, "0")}`;
  const capRows = (count: number, shownCount: number, from: number) => Array.from({ length: count }, (_, at) => ({ suggestion: rowKey(from + at), shown: at < shownCount, prefilledRole: null, outcome: null }));
  add({
    caseKey: "RL-SUGGEST-CAP", fr018Item: 7, user: "network-cleared", inMemory: true, backends: SYS(), attempts: [
      { name: "first read of 25 pending rows", action: "save", result: "saved", message: null, statusAfter: "draft", more: suggestionCap.pendingRows > shownFirst, suggestions: capRows(suggestionCap.pendingRows, shownFirst, 0) },
      { name: "read after a save that kept the rows shown", action: "save", result: "saved", message: null, statusAfter: "draft", more: suggestionCap.pendingRows - shownFirst > shownAfter, suggestions: capRows(suggestionCap.pendingRows - shownFirst, shownAfter, shownFirst) },
      { name: "a draft with 38 links shows none", action: "save", result: "saved", message: null, statusAfter: "draft", more: false, suggestions: capRows(2, Math.min(2, cap(suggestionCap.wideDraftLinks)), 0) },
      { name: "a cap of 0 says nothing more is pending", action: "save", result: "saved", message: null, statusAfter: "draft", more: false, suggestions: [] },
    ],
  });

  // RL-VOLUME-RECORDS and RL-VOLUME-PEOPLE: made in memory by role-lens-volume.ts from the same parameters.
  const parameters = loadVolumeParameters();
  const listed = Array.from({ length: Math.min(parameters.records.count, parameters.records.listedPerType) }, (_, at) => volumeRecordKey(at));
  add({
    caseKey: "RL-VOLUME-RECORDS", fr018Item: 1, user: "network-cleared", inMemory: true, backends: SYS(), surfaces: [{
      surface: "LS-06", subject: null, choice: { externalRole: parameters.records.role }, listed, mustNotAppear: [volumeRecordKey(parameters.records.listedPerType)], empty: false, more: parameters.records.count > parameters.records.listedPerType,
    }],
  });
  add({
    caseKey: "RL-VOLUME-PEOPLE", fr018Item: 1, user: "network-cleared", inMemory: true, backends: SYS(), surfaces: [{
      surface: "LS-03", subject: volumePersonKey(0), choice: {}, listed: [], mustNotAppear: [volumePersonKey(parameters.people.rollUpLimit)], empty: true, rollUpComplete: parameters.people.count <= parameters.people.rollUpLimit,
    }],
  });
}
