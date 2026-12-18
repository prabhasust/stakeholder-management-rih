// F-016 T011 (FR-032; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the interaction answer key. For each case of the interaction
// plan and each seeded user who tests it, the results the interaction tests compare against: the timelines, filters,
// drafts, confirmations, writes, removals, source outcomes and masked fields, worked out under F-006's rule
// (access-answer-key.ts `userSeesRecord`, `userMayAct`) as that user sees the records seed. Written to
// data/synthetic/answer-key/interaction-answer-key.json before the interaction items (the generation log records the
// order). Test-only: no module of the hub, a mock or a connector may name this file (tests/unit/interaction-answer-key.test.ts).
import { userMayAct, userSeesRecord } from "./access-answer-key";
import { rowIdOf, type RecordPerson } from "./hub-records";
import {
  instantOf, plannedInteractions, type InteractionInputs, type PlanCase, type PlannedInteraction, type SourceRecord, type SourceType,
} from "./interaction-items";
import { resolveTestUser } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Row = Record<string, unknown>;

/** One row of the records seed, as the key reads it. */
export interface SeedRowInput { itemId: string; scope: string; sensitivity: Sensitivity; mockSeedForm: Row }

export interface InteractionAnswerKeyInputs {
  packVersion: string;
  users: readonly SeededHubUserEntry[];
  inputs: InteractionInputs;
  /** Every row of the records seed (SYS-006), this feature's items included: the key is read from the seed, not the plan. */
  rows: readonly SeedRowInput[];
}

export interface InteractionAnswerKey {
  packVersion: string;
  writtenBeforeItems: true;
  simulatedMarking: "SIMULATED DATA";
  now: string;
  entries: Array<Record<string, unknown> & { caseId: string; seededUser: string }>;
  sources: Array<{ interactionId: string; sourceType: SourceType }>;
  commitmentOrder: string[];
}

interface Held { id: string; itemId: string; row: Row; scope: string; sensitivity: Sensitivity; entitySet: string }

const REMOVED = 1;
const PAGE_SIZE = 25;
const SYSTEM_OF_SOURCE: Record<SourceType, "SYS-002" | "SYS-021" | "SYS-004"> = { email: "SYS-002", "calendar-event": "SYS-021", document: "SYS-004" };
const MASKED_FIELDS = ["notes", "stakeholderViews"];
const RECORDS_TEST = { test: "read the case's records as the seeded user through CON-08", expect: "pass" };

const CANBERRA_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Canberra", year: "numeric", month: "2-digit", day: "2-digit" });
/** The Canberra calendar day (YYYY-MM-DD) of an instant: the day a user filters by. */
const canberraDay = (milliseconds: number) => CANBERRA_DAY.format(new Date(milliseconds));

/** Where each organisation sits: as the seed has it, or as it is after a planned move. */
type ParentOf = (organisation: Held) => unknown;
const seededParentOf: ParentOf = (organisation) => organisation.row._parentaccountid_value;

/**
 * The key's own reading of the records seed: who sees which row, and the timeline of a person or an organisation as one
 * seeded user sees it. Exported so a test can ask for every seeded user, not only the users each case names (SC-001);
 * the key file holds the cases' users only. No product code is used here.
 */
export function seedViewOf(rows: readonly SeedRowInput[], nowMilliseconds: number) {
  // The records seed's rows by table. A planted fault fixture (FAULT-...) is left out: it is a deliberate copy of a real
  // record that only a fault run serves, and counting it would put one interaction on a timeline twice.
  const records = rows.filter((row) => !row.itemId.startsWith("FAULT-"));
  const held: Held[] = records.filter((row) => row.mockSeedForm["@srih.entitySet"] !== undefined && rowIdOf(row.mockSeedForm) !== undefined).map((row) => ({
    id: String(rowIdOf(row.mockSeedForm)), itemId: row.itemId, row: row.mockSeedForm, scope: row.scope, sensitivity: row.sensitivity, entitySet: String(row.mockSeedForm["@srih.entitySet"]),
  }));
  const byId = new Map(held.map((entry) => [entry.id, entry]));
  const of = (entitySet: string) => held.filter((entry) => entry.entitySet === entitySet);
  const interactions = of("srih_interactions");
  const organisations = of("accounts");
  const linksOf = new Map<string, Held[]>();
  for (const link of of("srih_links")) linksOf.set(String(link.row._srih_artefact_value), [...(linksOf.get(String(link.row._srih_artefact_value)) ?? []), link]);

  // What a user sees: F-006's rule, and a draft is its owner's alone (with the links to it).
  const isOthersDraft = (user: SeededHubUserEntry, interaction: Held) => interaction.row.srih_status === "draft" && interaction.row._srih_responsibleperson_value !== user.hubUserId;
  const sees = (user: SeededHubUserEntry, entry: Held | undefined): boolean => {
    if (!entry || !userSeesRecord(user, entry.entitySet, entry.scope, entry.sensitivity)) return false;
    if (entry.entitySet === "srih_interactions") return !isOthersDraft(user, entry);
    if (entry.entitySet === "srih_links") {
      const artefact = byId.get(String(entry.row._srih_artefact_value));
      return artefact?.entitySet !== "srih_interactions" || !isOthersDraft(user, artefact);
    }
    return true;
  };
  const isRemoved = (entry: Held) => entry.row.statecode === REMOVED;

  // Organisations: the units a user sees under one, a hidden level skipped (F-014's reading of FR-020).
  const visibleDescendantIds = (user: SeededHubUserEntry, id: string, parentOf: ParentOf): string[] =>
    organisations.filter((child) => parentOf(child) === id && sees(user, child)).flatMap((child) => [child.id, ...visibleDescendantIds(user, child.id, parentOf)]);
  /** The name an organisation had on a date: its earlier name before a rename. */
  const nameOn = (unit: Held, occurredAt: number) => {
    const changed = typeof unit.row.srih_namechangedon === "string" ? Date.parse(unit.row.srih_namechangedon) : undefined;
    return changed !== undefined && occurredAt < changed ? String(unit.row.srih_earliername) : String(unit.row.name);
  };

  const entryOf = (user: SeededHubUserEntry, interaction: Held) => {
    const occurredAt = Date.parse(String(interaction.row.srih_occurredat));
    const byPerson = new Map<string, string[]>();
    for (const link of linksOf.get(interaction.id) ?? []) {
      const person = byId.get(String(link.row._srih_person_value));
      if (!sees(user, link) || !sees(user, person)) continue;
      const roles = byPerson.get(person!.id) ?? [];
      if (link.row._srih_role_value) roles.push(String(link.row._srih_role_value));
      byPerson.set(person!.id, roles);
    }
    return {
      kind: "interaction" as const, id: interaction.id, group: occurredAt > nowMilliseconds ? "upcoming" : "history", status: String(interaction.row.srih_status), occurredAt,
      people: [...byPerson.entries()].sort(([first], [second]) => first.localeCompare(second)).map(([personId, roles]) => {
        const unit = byId.get(String(byId.get(personId)?.row._parentcustomerid_value));
        return { person: personId, organisationName: unit ? nameOn(unit, occurredAt) : null, roles: [...new Set(roles)].sort() };
      }),
    };
  };
  type TimelineEntry = ReturnType<typeof entryOf>;

  /** Upcoming first, soonest first; then history, newest first. Same instant: subject, then id. */
  const inOrder = (entries: TimelineEntry[]) => {
    const subjectOf = (entry: TimelineEntry) => String(byId.get(entry.id)?.row.srih_subject);
    const compare = (first: TimelineEntry, second: TimelineEntry) => subjectOf(first).localeCompare(subjectOf(second)) || first.id.localeCompare(second.id);
    const upcoming = entries.filter((entry) => entry.group === "upcoming").sort((first, second) => first.occurredAt - second.occurredAt || compare(first, second));
    const history = entries.filter((entry) => entry.group === "history").sort((first, second) => second.occurredAt - first.occurredAt || compare(first, second));
    return [...upcoming, ...history];
  };

  const timelineOfRecord = (user: SeededHubUserEntry, recordType: "person" | "organisation", focus: Held, parentOf: ParentOf = seededParentOf) => {
    if (!sees(user, focus)) return { recordType, recordId: focus.id, entries: [], commitmentIds: [] as string[], expect: "not_found" as const, all: [] as TimelineEntry[] };
    const unitIds = recordType === "person" ? [] : [focus.id, ...visibleDescendantIds(user, focus.id, parentOf)];
    const personIds = new Set(recordType === "person" ? [focus.id] : of("contacts").filter((person) => unitIds.includes(String(person.row._parentcustomerid_value)) && sees(user, person)).map((person) => person.id));
    const entries = inOrder(interactions.filter((interaction) => !isRemoved(interaction) && sees(user, interaction)
      && (linksOf.get(interaction.id) ?? []).some((link) => personIds.has(String(link.row._srih_person_value)) && sees(user, link)))
      .map((interaction) => entryOf(user, interaction)));
    const pageBreaksAt25 = Array.from({ length: Math.floor((entries.length - 1) / PAGE_SIZE) }, (_, index) => (index + 1) * PAGE_SIZE);
    const stripped = entries.map(({ occurredAt: _occurredAt, ...entry }) => entry);
    // The commitments that join the timeline as their own kind (F-021 FR-026): open or done, not removed, each linked to a person
    // of this timeline. A cancelled one is not an entry (UI-02). Their order is F-021's key's; here only which ones are named.
    const commitmentIds = of("srih_commitments").filter((commitment) => commitment.row.statecode !== REMOVED && commitment.row.srih_status !== "cancelled"
      && sees(user, commitment) && (linksOf.get(commitment.id) ?? []).some((link) => personIds.has(String(link.row._srih_person_value)) && sees(user, link)))
      .map((commitment) => commitment.id).sort();
    return { recordType, recordId: focus.id, entries: stripped, commitmentIds, ...(pageBreaksAt25.length > 0 ? { pageBreaksAt25 } : {}), ...(recordType === "organisation" ? { rollUpComplete: true } : {}), expect: "ok" as const, all: entries };
  };

  return { byId, of, linksOf, organisations, sees, isRemoved, timelineOfRecord };
}

export function createInteractionAnswerKey(source: InteractionAnswerKeyInputs): InteractionAnswerKey {
  const { inputs } = source;
  const { plan } = inputs;
  const nowText = instantOf({ daysBeforeT: -plan.now.dayOffset, time: plan.now.time });
  const nowMilliseconds = Date.parse(nowText);

  const { byId, of, linksOf, organisations, sees, isRemoved, timelineOfRecord } = seedViewOf(source.rows, nowMilliseconds);

  const userOf = new Map(source.users.map((user) => [user.hubUserId, user]));
  const resolve = (profile: string) => {
    const resolved = resolveTestUser(profile, source.users as readonly RecordPerson[], plan);
    return userOf.get(resolved.hubUserId)!;
  };

  const organisationNamed = (name: string) => organisations.find((entry) => entry.row.name === name || entry.row.srih_earliername === name);
  const personOfCast = (castId: string) => {
    const cast = inputs.register.cast.find((person) => person.personId === castId);
    return of("contacts").find((entry) => entry.row.fullname === cast?.inventedName);
  };

  const planned = plannedInteractions(inputs, source.users as readonly RecordPerson[]);
  const plannedByKey = new Map(planned.map((entry) => [entry.plan.key, entry]));
  const plannedOf = (key: string): PlannedInteraction => {
    const found = plannedByKey.get(key);
    if (!found) throw new Error(`interaction-key-unknown-interaction ${key}`);
    return found;
  };
  const heldOf = (key: string) => byId.get(plannedOf(key).rowId);
  const sourceRecord = (id: string): SourceRecord | undefined => inputs.sources.find((record) => record.id === id);

  // --- timelines -----------------------------------------------------------------------------

  const topicsOf = (interaction: Held) => (Array.isArray(interaction.row["@srih.topics"]) ? (interaction.row["@srih.topics"] as string[]) : []);
  const timelineOf = (user: SeededHubUserEntry, target: { person?: string; organisation?: string }, parentOf: ParentOf = seededParentOf) => {
    const focus = target.person ? personOfCast(target.person) : organisationNamed(String(target.organisation));
    if (!focus) throw new Error(`interaction-key-timeline-target-missing ${JSON.stringify(target)}`);
    return timelineOfRecord(user, target.person ? "person" : "organisation", focus, parentOf);
  };
  type TimelineEntry = ReturnType<typeof timelineOfRecord>["all"][number];

  const typeOf = (id: string) => String(byId.get(id)?.row.srih_interactiontype);
  const ownerOf = (id: string) => String(byId.get(id)?.row._srih_responsibleperson_value);
  const distinct = (values: string[]) => [...new Set(values)].sort();
  /** The words of five letters or more in one text: what the key tries in the keyword box. */
  const wordsOf = (value: unknown) => String(value ?? "").split(/[^A-Za-z]+/).filter((word) => word.length >= 5);
  /** FR-012: the keyword box matches the subject or the summary, ignoring letter case. */
  const holdsWord = (id: string, word: string) => [byId.get(id)?.row.srih_subject, byId.get(id)?.row.srih_summary]
    .some((value) => String(value ?? "").toLowerCase().includes(word.toLowerCase()));

  interface KeyFilters { type?: string; role?: string; topic?: string; person?: string; owner?: string; q?: string; from?: string; to?: string }

  /** FR-012: an entry is shown only when it meets every chosen filter. */
  const matches = (entry: TimelineEntry, filters: KeyFilters) => {
    const day = canberraDay(entry.occurredAt);
    return (filters.type === undefined || typeOf(entry.id) === filters.type)
      && (filters.role === undefined || entry.people.some((person) => person.roles.includes(filters.role!)))
      && (filters.topic === undefined || topicsOf(byId.get(entry.id)!).includes(filters.topic))
      && (filters.person === undefined || entry.people.some((person) => person.person === filters.person))
      && (filters.owner === undefined || ownerOf(entry.id) === filters.owner)
      && (filters.q === undefined || holdsWord(entry.id, filters.q))
      && (filters.from === undefined || day >= filters.from) && (filters.to === undefined || day <= filters.to);
  };

  /**
   * The person, owner and keyword combinations (SC-004), alone and together. Each single filter is chosen so that it
   * leaves some entries out where the timeline allows it, so a hub that ignored the filter would not match the key.
   */
  const peopleOwnerAndKeywordSets = (entries: TimelineEntry[], subjectId: string): KeyFilters[] => {
    const narrows = (filters: KeyFilters) => {
      const count = entries.filter((entry) => matches(entry, filters)).length;
      return count > 0 && count < entries.length;
    };
    const firstNarrowing = (values: string[], filtersOfValue: (value: string) => KeyFilters) => values.find((value) => narrows(filtersOfValue(value))) ?? values[0];

    const people = distinct(entries.flatMap((entry) => entry.people.map((one) => one.person))).filter((id) => id !== subjectId);
    const person = firstNarrowing(people, (value) => ({ person: value }));
    const owner = firstNarrowing(distinct(entries.map((entry) => ownerOf(entry.id))), (value) => ({ owner: value }));
    // A word of a summary, sent in capitals: it proves the summary is searched and letter case is ignored.
    const words = distinct(entries.flatMap((entry) => wordsOf(byId.get(entry.id)?.row.srih_summary).map((word) => word.toUpperCase())));
    const q = firstNarrowing(words, (value) => ({ q: value }));
    // The latest day that is not the newest: a `to` that must leave the newest entries out.
    const to = distinct(entries.map((entry) => canberraDay(entry.occurredAt))).at(-2);

    // One entry that has a topic and another person: every filter at once is taken from it, so it is found.
    const pivot = entries.find((entry) => topicsOf(byId.get(entry.id)!).length > 0 && entry.people.some((one) => one.person !== subjectId)) ?? entries[0];
    const other = pivot.people.find((one) => one.person !== subjectId) ?? pivot.people[0];
    const day = canberraDay(pivot.occurredAt);
    const topic = topicsOf(byId.get(pivot.id)!)[0];
    const role = pivot.people.flatMap((one) => one.roles)[0];
    const word = wordsOf(byId.get(pivot.id)?.row.srih_summary)[0] ?? wordsOf(byId.get(pivot.id)?.row.srih_subject)[0];
    const everything: KeyFilters = {
      from: day, to: day, type: typeOf(pivot.id), ...(role ? { role } : {}), ...(topic ? { topic } : {}),
      ...(other ? { person: other.person } : {}), owner: ownerOf(pivot.id), ...(word ? { q: word.toLowerCase() } : {}),
    };

    return [
      ...(to ? [{ to }] : []),
      ...(person ? [{ person }, { person, owner }] : []),
      { owner },
      ...(q ? [{ q }] : []),
      ...(q && to ? [{ owner, q, to }] : []),
      everything,
    ];
  };

  /**
   * The commitment kind keeps the keyword filter only (F-021 FR-026, TB-01): with only `q` chosen, the timeline's commitments whose
   * title holds it stay; with any other filter chosen they all go.
   */
  const commitmentsKept = (timeline: ReturnType<typeof timelineOf>, filters: KeyFilters): string[] =>
    filters.q === undefined || Object.keys(filters).some((name) => name !== "q") ? []
      : (timeline.commitmentIds ?? []).filter((id) => String(byId.get(id)?.row.srih_title ?? "").toLowerCase().includes(filters.q!.toLowerCase()));

  /** The filter combinations of one timeline, with the entries each gives, in the timeline's order. */
  const filtersOf =(timeline: ReturnType<typeof timelineOf>) => {
    const entries = timeline.all;
    if (entries.length === 0) return [];
    const types = distinct(entries.map((entry) => typeOf(entry.id)));
    const roles = distinct(entries.flatMap((entry) => entry.people.flatMap((person) => person.roles)));
    const topics = distinct(entries.flatMap((entry) => topicsOf(byId.get(entry.id)!)));
    const days = entries.map((entry) => canberraDay(entry.occurredAt)).sort();
    const from = days[Math.floor(days.length / 2)];
    const to = days[days.length - 1];
    const choices = {
      types, roles, topics,
      people: distinct(entries.flatMap((entry) => entry.people.map((person) => person.person))),
      owners: distinct(entries.map((entry) => ownerOf(entry.id))),
    };
    const sets: KeyFilters[] = [
      { type: types[0] }, ...(roles[0] ? [{ role: roles[0] }] : []), ...(topics[0] ? [{ topic: topics[0] }] : []), { from, to },
      { type: types[0], ...(roles[0] ? { role: roles[0] } : {}) },
      ...peopleOwnerAndKeywordSets(entries, timeline.recordId),
    ];
    return sets.map((filters) => ({ timeline: timeline.recordId, filters, entryIds: [...entries.filter((entry) => matches(entry, filters)).map((entry) => entry.id), ...commitmentsKept(timeline, filters)], choices }));
  };

  /** The old and the new parent's timelines once the branch has moved (Story 2 sc. 4: under its current parent only). */
  const timelinesAfterMove = (user: SeededHubUserEntry, move: NonNullable<PlanCase["move"]>) => {
    const branch = organisationNamed(move.branch);
    const newParent = organisationNamed(move.to);
    if (!branch || !newParent) throw new Error(`interaction-key-move-target-missing ${move.branch} ${move.to}`);
    const parentAfterMove: ParentOf = (organisation) => (organisation.id === branch.id ? newParent.id : seededParentOf(organisation));
    return [move.from, move.to].map((organisation) => {
      const { all: _all, commitmentIds: _commitmentIds, ...timeline } = timelineOf(user, { organisation }, parentAfterMove);
      return timeline;
    });
  };

  // --- drafts, confirmations, masked fields ---------------------------------------------------

  const typeOfInteraction = (interaction: Held) => plan.types.find((type) => type.code === interaction.row.srih_interactiontype);
  const confirmationOf = (user: SeededHubUserEntry, interaction: Held) => {
    if (!sees(user, interaction)) return { expect: "not_found" };
    const links = linksOf.get(interaction.id) ?? [];
    const kinds = links.map((link) => byId.get(String(link.row._srih_person_value))?.row.srih_persontype);
    if (links.some((link) => !link.row._srih_role_value)) return { expect: "bad_request", field: "people", reason: "role_required" };
    if (!kinds.includes("internal")) return { expect: "bad_request", field: "people", reason: "internal_person_required" };
    if (!kinds.includes("external") && !typeOfInteraction(interaction)?.internalOnly) return { expect: "bad_request", field: "people", reason: "external_person_required" };
    return { expect: "ok" };
  };

  // --- writes ---------------------------------------------------------------------------------

  const mayCreate = (user: SeededHubUserEntry, scope: unknown, sensitivity: unknown) =>
    userMayAct(user, "create", "srih_interactions", true) && userSeesRecord(user, "srih_interactions", String(scope), sensitivity as Sensitivity);
  // Q6 option A: a Relationship Owner also changes an interaction linked to an external person they are responsible for,
  // or to that person's organisation. Our own staff on the interaction are not stakeholders and own nothing.
  const ownsLinkedStakeholder = (user: SeededHubUserEntry, interaction: Held) => user.roles.includes("relationship_owner")
    && (linksOf.get(interaction.id) ?? []).some((link) => {
      const person = byId.get(String(link.row._srih_person_value));
      if (!person || person.row.srih_persontype === "internal") return false;
      const organisation = byId.get(String(person.row._parentcustomerid_value));
      return [person, organisation].some((record) => record?.row._srih_responsibleperson_value === user.hubUserId);
    });
  const mayEditOne = (user: SeededHubUserEntry, interaction: Held) =>
    userMayAct(user, "edit", "srih_interactions", interaction.row._srih_responsibleperson_value === user.hubUserId || ownsLinkedStakeholder(user, interaction));
  const writeOf = (user: SeededHubUserEntry, formKey: string) => {
    const form = plan.forms[formKey];
    if (!form) throw new Error(`interaction-key-unknown-form ${formKey}`);
    const input = { form: formKey, ...form.input };
    const created = (formInput: Record<string, unknown>) => {
      if (!mayCreate(user, formInput.scope, formInput.sensitivity)) return { expect: "not_allowed" };
      if (form.refusal) return { expect: "bad_request", field: form.refusal.field, reason: form.refusal.reason };
      const people = (formInput.people as Array<{ person: string }>).filter((attendee) => attendee.person !== "internal").map((attendee) => String(personOfCast(attendee.person)?.id));
      return { expect: "created", interactionsCreated: 1, appearsOn: people };
    };
    switch (form.operation) {
      case "createInteraction": return { operation: "createInteraction", input, outcome: created(form.input) };
      case "retry": {
        const original = plan.forms[String(form.input.sameAs)];
        const mayRepeat = mayCreate(user, original.input.scope, original.input.sensitivity);
        return { operation: "retry", input, outcome: mayRepeat ? { expect: "created", interactionsCreated: 1 } : { expect: "not_allowed", interactionsCreated: 0 } };
      }
      case "updateInteraction": case "conflict": {
        const target = heldOf(String(form.input.target));
        const outcome = !sees(user, target) ? { expect: "not_found" } : !mayEditOne(user, target!) ? { expect: "not_allowed" } : { expect: form.operation === "conflict" ? "conflict" : "ok" };
        return { operation: form.operation, input, outcome };
      }
      case "refuseHardDelete": return { operation: "refuseHardDelete", input, outcome: sees(user, heldOf(String(form.input.target))) ? { expect: "never_deleted" } : { expect: "not_found" } };
      case "settingChange": return { operation: "settingChange", input, outcome: { expect: userMayAct(user, "edit", "srih_settings", false) ? "ok" : "not_allowed" } };
      case "addReferenceValue": return { operation: "addReferenceValue", input, outcome: { expect: userMayAct(user, "create", "srih_topics", false) ? "created" : "not_allowed" } };
      case "changeReferenceValue": return { operation: "changeReferenceValue", input, outcome: { expect: userMayAct(user, "edit", "srih_topics", false) ? "ok" : "not_allowed" } };
      default: throw new Error(`interaction-key-unknown-operation ${form.operation}`);
    }
  };

  // --- removals (a soft delete is the S&E Lead's, an archive the Data Steward's: F-006's `delete` rows) ----------

  const removalsOf = (user: SeededHubUserEntry, steps: NonNullable<PlanCase["removals"]>) => {
    const state = new Map<string, string | null>();
    const stateOf = (interaction: Held) => (state.has(interaction.id) ? state.get(interaction.id)! : isRemoved(interaction) ? String(interaction.row.srih_removal) : null);
    const mayRemove = (kind: string) => userMayAct(user, "delete", "srih_interactions", false) && user.roles.includes(kind === "soft-deleted" ? "se_lead" : "data_steward");
    const placeOf = (kind: string) => (kind === "soft-deleted" ? "removed-list" : "archived-list");
    return steps.map(({ interaction: key, action }) => {
      const interaction = heldOf(key);
      const id = plannedOf(key).rowId;
      if (!interaction || !sees(user, interaction)) return { interaction: id, action, outcome: { expect: "not_found" } };
      const current = stateOf(interaction);
      if (action === "list-removed") {
        if (!user.roles.includes("se_lead") && !user.roles.includes("data_steward")) return { interaction: id, action, outcome: { expect: "not_allowed" } };
        const listed = current !== null && mayRemove(current);
        return { interaction: id, action, outcome: { expect: "ok", ...(listed ? { appearsOn: [id] } : { absentFrom: [id] }) } };
      }
      if (action === "restore") {
        if (current === null) return { interaction: id, action, outcome: { expect: "bad_request", field: "removal", reason: "not_removed" } };
        if (!mayRemove(current)) return { interaction: id, action, outcome: { expect: "not_allowed" } };
        state.set(interaction.id, null);
        return { interaction: id, action, outcome: { expect: "ok", appearsOn: ["timeline"], absentFrom: [placeOf(current)] } };
      }
      const kind = action === "soft-delete" ? "soft-deleted" : "archived";
      if (!mayRemove(kind)) return { interaction: id, action, outcome: { expect: "not_allowed" } };
      if (current !== null) return { interaction: id, action, outcome: { expect: "bad_request", field: "removal", reason: "already_removed" } };
      state.set(interaction.id, kind);
      return { interaction: id, action, outcome: { expect: "ok", appearsOn: [placeOf(kind)], absentFrom: ["timeline"] } };
    });
  };

  // --- sources (FR-023) -----------------------------------------------------------------------

  const sourceOf = (user: SeededHubUserEntry, key: string) => {
    const entry = plannedOf(key);
    const interaction = byId.get(entry.rowId);
    const planSource = entry.plan.source!;
    const link = String(interaction?.row.srih_sourcelink);
    const record = planSource.state === "gone" ? undefined : sourceRecord(link);
    let outcome: string;
    if (!sees(user, interaction)) outcome = "not_found";
    // DEC-F016-10: the mail connector answers not_found for "gone" and for "not yours", so only the owner is told "gone".
    else if (planSource.state === "gone") outcome = entry.owner.hubUserId === user.hubUserId ? "source_gone" : "source_not_yours";
    else if (planSource.sourceType === "calendar-event") outcome = "source_unavailable";
    else if (planSource.sourceType === "email") outcome = record?.ownerUserId === user.hubUserId ? "opened" : "source_not_yours";
    else if (record && userSeesRecord(user, "srih_documents", record.scope, record.sensitivity)) outcome = "opened";
    // The document store gives one reply for a removed and a hidden file (DS-09), so the owner is told "gone" for both.
    else outcome = entry.owner.hubUserId === user.hubUserId ? "source_gone" : "source_not_yours";
    return { interaction: entry.rowId, outcome, sourceType: planSource.sourceType, system: SYSTEM_OF_SOURCE[planSource.sourceType], record };
  };
  const connectorTestOf = (outcome: string, sourceType: SourceType): { test: string; expect: string } => {
    const noun = sourceType === "email" ? "message" : sourceType === "calendar-event" ? "event" : "document";
    const connector = sourceType === "email" ? "CON-02" : sourceType === "calendar-event" ? "CON-03" : "CON-05";
    if (outcome === "opened") return { test: `get the ${noun} by id as the user who may open it through ${connector}`, expect: "found" };
    if (outcome === "source_unavailable") return { test: `calendar capture is off by default, so no ${noun} is read through ${connector}`, expect: "source_unavailable" };
    if (outcome === "source_gone") return { test: `get a ${noun} that no longer exists through ${connector}`, expect: "not_found" };
    return { test: `get the ${noun} by id as a user who may not open it through ${connector}`, expect: "not_found" };
  };

  // --- one entry for each (case, seeded user) --------------------------------------------------

  const entryFor = (planCase: PlanCase, profile: string) => {
    const user = resolve(profile);
    const timelines = (planCase.timelines ?? []).map((target) => timelineOf(user, target));
    const sources = (planCase.sources ?? []).map((key) => sourceOf(user, key));
    const masked = (planCase.masked ?? []).filter((key) => sees(user, heldOf(key))).map((key) => ({ interaction: plannedOf(key).rowId, fields: user.holdsColumnProfile ? [] : MASKED_FIELDS }));
    const touched = new Set([...(planCase.interactions ?? []), ...(planCase.drafts ?? []), ...(planCase.masked ?? []), ...(planCase.sources ?? []), ...(planCase.removals ?? []).map((step) => step.interaction)]);
    const backends: Array<{ system: string; items: string[]; connectorTests: Array<{ test: string; expect: string }> }> = [
      { system: "SYS-006", items: [...touched].map((key) => plannedOf(key).itemId).sort(), connectorTests: [RECORDS_TEST] },
    ];
    for (const system of ["SYS-002", "SYS-021", "SYS-004"] as const) {
      const ofSystem = sources.filter((entry) => entry.system === system);
      if (ofSystem.length === 0) continue;
      backends.push({
        system,
        items: ofSystem.flatMap((entry) => (entry.record ? [entry.record.itemId] : [])).sort(),
        connectorTests: ofSystem.map((entry) => connectorTestOf(entry.outcome, entry.sourceType)),
      });
    }
    return {
      caseId: planCase.caseId, seededUser: user.hubUserId,
      ...(timelines.length > 0 ? { timelines: timelines.map(({ all: _all, commitmentIds: _commitmentIds, ...timeline }) => timeline) } : {}),
      ...(planCase.filters ? { filters: timelines.flatMap(filtersOf) } : {}),
      ...(planCase.move ? { timelinesAfterMove: timelinesAfterMove(user, planCase.move) } : {}),
      ...(planCase.drafts ? {
        draftsSeen: planCase.drafts.filter((key) => sees(user, heldOf(key))).map((key) => plannedOf(key).rowId),
        confirmations: planCase.drafts.map((key) => ({ interaction: plannedOf(key).rowId, outcome: confirmationOf(user, heldOf(key)!) })),
      } : {}),
      ...(planCase.writes ? { writes: planCase.writes.map((formKey) => writeOf(user, formKey)) } : {}),
      ...(planCase.removals ? { removals: removalsOf(user, planCase.removals) } : {}),
      ...(sources.length > 0 ? { sources: sources.map(({ interaction, outcome }) => ({ interaction, outcome })) } : {}),
      ...(masked.length > 0 || planCase.masked ? { masked } : {}),
      backends,
    };
  };

  const entries = plan.cases.flatMap((planCase) => planCase.testUsers.map((profile) => entryFor(planCase, profile)));

  // The order of the commitments the timeline shows: the overdue ones (oldest first), then the upcoming ones (soonest first).
  const commitments = of("srih_commitments");
  const dueOf = (entry: Held) => String(entry.row.srih_duedate);
  const byDueThenId = (first: Held, second: Held) => dueOf(first).localeCompare(dueOf(second)) || first.id.localeCompare(second.id);
  // Overdue means due before now and not done, whatever the status word says.
  const notDone = commitments.filter((entry) => entry.row.srih_status !== "done");
  const overdue = notDone.filter((entry) => Date.parse(dueOf(entry)) < nowMilliseconds).sort(byDueThenId);
  const upcoming = notDone.filter((entry) => Date.parse(dueOf(entry)) >= nowMilliseconds).sort(byDueThenId);

  return {
    packVersion: source.packVersion, writtenBeforeItems: true, simulatedMarking: "SIMULATED DATA", now: nowText, entries,
    sources: planned.filter((entry) => entry.plan.source).map((entry) => ({ interactionId: entry.rowId, sourceType: entry.plan.source!.sourceType })),
    commitmentOrder: [...overdue, ...upcoming].map((entry) => entry.id),
  };
}
