// F-014 T014 (FR-031; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the register answer key. For each FR-030 case of the
// register plan and each seeded user who tests it, the expected results the register tests compare against, worked
// out under F-006's rule (access-answer-key.ts `userSeesRecord`) as that user sees the hierarchy. Written to
// data/synthetic/answer-key/register-answer-key.json before the register items (the generation log records the order).
// Test-only: never loaded by the hub or a mock (tests/security/answer-key-not-loaded.test.ts).
import { userSeesRecord } from "./access-answer-key";
import type { RecordPerson } from "./hub-records";
import { resolveTestUser, RETIRED_ROLE_ID, type RegisterInputs, type RegisterPlanCase } from "./register-items";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

type Row = Record<string, unknown>;
type Entry = Record<string, unknown> & { caseId: string; frItem: number; seededUser: string };

export interface RegisterAnswerKey {
  packVersion: string;
  generatedFrom: { recordsSeedSha256: string; identitySeedSha256: string };
  simulatedMarking: "SIMULATED DATA";
  entries: Entry[];
}

/** A hub user account of the identity seed, as the directory sync reads it (data-model section 2). */
export interface HubAccount { id: string; givenName: string; surname: string; jobTitle: string; mail: string; department?: string }

export interface RegisterAnswerKeyInputs {
  packVersion: string;
  recordsSeedSha256: string;
  identitySeedSha256: string;
  users: readonly SeededHubUserEntry[];
  /** The register's items, and (F-016) the records seed's interaction and link rows, which Roles seen and last contact count. */
  registerItems: readonly ItemRow[];
  /**
   * Every organisation item of the pack, earlier features' included (F-005, F-013). The register lists every
   * organisation the user may open, so "the organisations a user sees" is worked out over all of them.
   */
  allOrganisationItems: readonly ItemRow[];
  register: RegisterInputs;
  /** F-009's membership record: the active hub user accounts, which each get one internal person (DEC-F014-15). */
  hubAccounts: readonly HubAccount[];
}

/** What the key reads of an item: its row and where it is held. */
type ItemRow = Pick<PackItem, "mockSeedForm" | "scope" | "sensitivity">;

interface Held { id: string; row: Row; scope: string; sensitivity: Sensitivity; entitySet: string }

const ARCHIVED = 1;
const ASSIGN_BY_SCOPE_ROLES = ["se_lead", "data_steward"];
const RECORDS_BACKEND = { system: "SYS-006", connector: "CON-08", connectorTests: [{ test: "read as the seeded user through CON-08", expected: "pass" }] };
const DIRECTORY_BACKEND = { system: "SYS-001", connector: "CON-01", connectorTests: [{ test: "listUsers with workContact through CON-01", expected: "pass" }] };

/** The register's rows by table, with their placement, from the register items. */
function indexOf(items: readonly ItemRow[]) {
  const held = (item: ItemRow): Held => {
    const row = item.mockSeedForm;
    const entitySet = String(row["@srih.entitySet"]);
    const idColumn = Object.keys(row).find((column) => column.endsWith("id") && !column.startsWith("_") && typeof row[column] === "string" && /^5eed/.test(String(row[column]))) ?? "";
    return { id: String(row[idColumn]), row, scope: item.scope, sensitivity: item.sensitivity, entitySet };
  };
  const all = items.map(held);
  const of = (entitySet: string) => all.filter((entry) => entry.entitySet === entitySet);
  return {
    organisations: new Map(of("accounts").map((entry) => [entry.id, entry])),
    people: new Map(of("contacts").map((entry) => [entry.id, entry])),
    interactions: new Map(of("srih_interactions").map((entry) => [entry.id, entry])),
    links: of("srih_links"),
    /** The commitments, issues and risks the pages list as linked (F-026 added them to this key). */
    artefacts: all.filter((entry) => ["srih_commitments", "srih_issues", "srih_risks"].includes(entry.entitySet)),
    assignments: of("srih_relationshipassignments"),
  };
}

export function createRegisterAnswerKey(inputs: RegisterAnswerKeyInputs): RegisterAnswerKey {
  const { plan } = inputs.register;
  const index = indexOf(inputs.registerItems);
  const userOf = new Map(inputs.users.map((user) => [user.hubUserId, user]));
  const sees = (user: SeededHubUserEntry, held: Held | undefined) => held !== undefined && userSeesRecord(user, held.entitySet, held.scope, held.sensitivity);

  const parentOf = (id: string) => index.organisations.get(id)?.row._parentaccountid_value as string | undefined;
  /**
   * The ancestors a user sees, nearest first. A hidden level is skipped and the chain goes on above it, so what the
   * user sees is the hierarchy with that level removed (FR-020; the spec's "top organisation"; G2 decision 2).
   */
  const visibleAncestors = (user: SeededHubUserEntry, id: string): string[] => {
    const chain: string[] = [];
    for (let parent = parentOf(id); parent !== undefined; parent = parentOf(parent)) {
      if (sees(user, index.organisations.get(parent))) chain.push(parent);
    }
    return chain;
  };
  const topOf = (user: SeededHubUserEntry, id: string) => visibleAncestors(user, id).at(-1) ?? id;
  const childrenOf = (id: string) => [...index.organisations.values()].filter((entry) => entry.row._parentaccountid_value === id).map((entry) => entry.id).sort();
  /** The nearest organisation above one that the user may see: a unit under a hidden level hangs under it (FR-020). */
  const nearestVisibleParent = (user: SeededHubUserEntry, id: string): string | undefined => {
    for (let parent = parentOf(id); parent !== undefined; parent = parentOf(parent)) if (sees(user, index.organisations.get(parent))) return parent;
    return undefined;
  };
  const visibleChildrenOf = (user: SeededHubUserEntry, id: string) => [...index.organisations.values()]
    .filter((entry) => sees(user, entry) && nearestVisibleParent(user, entry.id) === id).map((entry) => entry.id).sort();
  const descendants = (user: SeededHubUserEntry, id: string): Record<string, unknown> =>
    Object.fromEntries(visibleChildrenOf(user, id).map((child) => [child, descendants(user, child)]));
  const visibleDescendantIds = (user: SeededHubUserEntry, id: string): string[] =>
    childrenOf(id).filter((child) => sees(user, index.organisations.get(child))).flatMap((child) => [child, ...visibleDescendantIds(user, child)]);

  const organisationByName = (name: string) => [...index.organisations.values()].find((entry) => entry.row.name === name || entry.row.srih_earliername === name);
  const personByCastId = (personId: string) => {
    const cast = inputs.register.cast.find((person) => person.personId === personId);
    return [...index.people.values()].find((entry) => entry.row.fullname === cast?.inventedName);
  };

  /** Links a user sees on interactions the user sees and that are confirmed: what Roles seen and last contact count. */
  const confirmedLinksOf = (user: SeededHubUserEntry, personIds: readonly string[]) => index.links.filter((link) => {
    const interaction = index.interactions.get(String(link.row._srih_artefact_value));
    return personIds.includes(String(link.row._srih_person_value)) && sees(user, link) && sees(user, interaction) && interaction?.row.srih_status === "confirmed";
  });
  const lastDateOf = (links: readonly Held[]) => links.map((link) => String(link.row.srih_linkdate)).sort().at(-1) ?? null;

  const tree = (user: SeededHubUserEntry, focus: string) => ({
    focus, ancestors: [...visibleAncestors(user, focus)].reverse(), descendants: sees(user, index.organisations.get(focus)) ? descendants(user, focus) : {}, truncated: false,
  });
  /** The ids of the records of one table that the user may open and that a link the user may see joins to one of these people. Every status counts (Q2). */
  const linkedIds = (user: SeededHubUserEntry, entitySet: string, personIds: readonly string[]) => index.artefacts
    .filter((artefact) => artefact.entitySet === entitySet && artefact.row.statecode !== ARCHIVED && sees(user, artefact)
      && index.links.some((link) => link.row._srih_artefact_value === artefact.id && personIds.includes(String(link.row._srih_person_value)) && sees(user, link)))
    .map((artefact) => artefact.id).sort();
  const record = (user: SeededHubUserEntry, held: Held) => {
    const isOrganisation = held.entitySet === "accounts";
    const peopleIds = isOrganisation
      ? [...index.people.values()].filter((person) => [held.id, ...visibleDescendantIds(user, held.id)].includes(String(person.row._parentcustomerid_value)) && sees(user, person)).map((person) => person.id)
      : [held.id];
    const unit = isOrganisation ? undefined : String(held.row._parentcustomerid_value);
    const nearestVisible = unit === undefined ? undefined : sees(user, index.organisations.get(unit)) ? unit : visibleAncestors(user, unit)[0] ?? null;
    return {
      id: held.id, found: sees(user, held), lastContact: sees(user, held) ? lastDateOf(confirmedLinksOf(user, peopleIds)) : null,
      commitments: linkedIds(user, "srih_commitments", peopleIds), issues: linkedIds(user, "srih_issues", peopleIds), risks: linkedIds(user, "srih_risks", peopleIds), documents: [],
      ...(isOrganisation
        ? { earlierName: (held.row.srih_earliername as string | undefined) ?? null, nameChangedOffsetDays: held.row.srih_namechangedon ? -plan.rename.daysBeforeT : null, rollUpComplete: true }
        : { visibleOrganisation: nearestVisible ?? null }),
    };
  };
  const rolesSeen = (user: SeededHubUserEntry, person: Held) => {
    const byRole = new Map<string, Held[]>();
    // A person the user may not open shows no role at all (FR-002), however many visible links name them.
    const linksOfPerson = sees(user, person) ? confirmedLinksOf(user, [person.id]) : [];
    for (const link of linksOfPerson) byRole.set(String(link.row._srih_role_value), [...(byRole.get(String(link.row._srih_role_value)) ?? []), link]);
    return {
      person: person.id,
      roles: [...byRole.entries()].sort(([first], [second]) => first.localeCompare(second))
        .map(([roleId, links]) => ({ roleId, count: links.length, lastDate: lastDateOf(links)!, retired: roleId === RETIRED_ROLE_ID })),
    };
  };
  const owners = (user: SeededHubUserEntry, held: Held, attempts: Array<{ action: string; outcome: string }>) => {
    const of = index.assignments.filter((assignment) => assignment.row._srih_stakeholder_value === held.id);
    const current = (type: string) => of.filter((assignment) => assignment.row.srih_assignmenttype === type && !assignment.row.srih_end);
    return {
      stakeholder: held.id, primary: (current("primary-owner")[0]?.row._srih_internaluser_value as string | undefined) ?? null,
      secondary: current("secondary").map((assignment) => String(assignment.row._srih_internaluser_value)).sort(),
      ended: of.filter((assignment) => assignment.row.srih_end).map((assignment) => assignment.id).sort(),
      ...(attempts.length > 0 ? { attempts } : {}),
    };
  };
  // FR-012, FR-014 (DEC-F014-12): only an update right by scope assigns a primary owner or names another at create.
  const assignsByScope = (user: SeededHubUserEntry) => user.roles.some((role) => ASSIGN_BY_SCOPE_ROLES.includes(role));
  const outcome = (allowed: boolean) => (allowed ? "allowed" : "refused");

  // Over every organisation of the records seed, not only the register's: the list door shows them all (FR-001, FR-002).
  const allOrganisations = indexOf(inputs.allOrganisationItems).organisations;
  const visibleOrganisationIds = (user: SeededHubUserEntry) => [...allOrganisations.values()].filter((entry) => entry.row.statecode !== ARCHIVED && sees(user, entry)).map((entry) => entry.id).sort();

  const duplicate = (user: SeededHubUserEntry, inputId: string) => {
    const input = plan.duplicateInputs.find((candidate) => candidate.inputId === inputId)!;
    if (input.kind === "organisation") {
      return { input: inputId, matches: [...index.organisations.values()].filter((entry) => entry.row.name === input.likeOrganisation && sees(user, entry)).map((entry) => ({ id: entry.id, reason: "same-organisation-name" })) };
    }
    const like = personByCastId(input.likePersonId!)!;
    const unit = input.unit ? organisationByName(input.unit)!.id : String(like.row._parentcustomerid_value);
    // The look-alike input is one of the pair saved again: the other look-alike's own name and unit, sent with its
    // id as `exceptId` (the record being changed is left out of its own matches). The pair share a surname and an
    // initial, not a name, so the first look-alike is no duplicate of it (FR-008; ASSUMPTION in implementation-notes).
    const lookAlike = input.lookAlikeOf ? personByCastId(input.lookAlikeOf)! : undefined;
    const name = String((lookAlike ?? like).row.fullname);
    const matches = [...index.people.values()].filter((person) => sees(user, person) && person.id !== lookAlike?.id).flatMap((person) => {
      if (input.sameEmail && person.row.emailaddress1 === like.row.emailaddress1) return [{ id: person.id, reason: "same-work-email" }];
      const sameTop = topOf(user, String(person.row._parentcustomerid_value)) === topOf(user, unit);
      return person.row.fullname === name && sameTop ? [{ id: person.id, reason: "same-name-and-organisation" }] : [];
    });
    return { input: inputId, matches };
  };

  const entriesFor = (planned: RegisterPlanCase, user: SeededHubUserEntry): Entry[] => {
    const base = { caseId: planned.caseId, frItem: planned.frItem, seededUser: user.hubUserId };
    const backends = planned.frItem === 10 ? [RECORDS_BACKEND, DIRECTORY_BACKEND] : [RECORDS_BACKEND];
    const focusOrganisation = planned.focus ? organisationByName(planned.focus) : undefined;
    const focusPerson = planned.focusPersonId ? personByCastId(planned.focusPersonId) : undefined;
    const focus = focusOrganisation ?? focusPerson;
    if (planned.focus && !focusOrganisation) throw new Error(`register-key-focus-missing ${planned.caseId}`);
    if (planned.focusPersonId && !focusPerson) throw new Error(`register-key-person-missing ${planned.caseId}`);
    switch (planned.frItem) {
      case 1: return [{ ...base, tree: tree(user, focusOrganisation!.id), backends }];
      case 2: case 9: return [{ ...base, record: record(user, focus!), backends }];
      case 3: return [{ ...base, ...(focusOrganisation ? { tree: tree(user, focusOrganisation.id) } : {}), record: record(user, focus!), backends }];
      case 4: return [{ ...base, rolesSeen: rolesSeen(user, focusPerson!), backends }];
      case 5: return [{ ...base, duplicate: duplicate(user, planned.input!), backends }];
      case 6: {
        const attempts = planned.kind === "engager-create-self" ? [{ action: "create-naming-self", outcome: "allowed" }]
          : planned.kind === "engager-create-other" ? [{ action: "create-naming-other", outcome: outcome(assignsByScope(user)) }]
            : planned.kind === "secondary-only-user" ? [] : [{ action: "change-primary", outcome: outcome(assignsByScope(user) && sees(user, focus)) }];
        return [{ ...base, owners: owners(user, focus!, attempts), backends }];
      }
      case 7: return [{ ...base, archive: { id: focus!.id, inDefaultList: false, inIncludeArchived: sees(user, focus), archiveOutcome: "refused" }, backends }];
      case 8: return [{ ...base, unverified: { id: focus!.id, badge: sees(user, focus), confirmOutcome: outcome(user.roles.includes("data_steward") && sees(user, focus)) }, backends }];
      case 10: {
        const accounts = planned.kind === "title-change" ? inputs.hubAccounts.slice(0, 1) : inputs.hubAccounts;
        // Every seeded user who may view business records in either scope finds every internal person (G2 decision 1).
        const findsInternal = userSeesRecord(user, "contacts", "hub-wide", "general");
        return accounts.map((account) => ({
          ...base,
          internalPerson: {
            hubUser: account.id, scope: "hub-wide", sensitivity: "general", responsiblePerson: account.id, owners: 0,
            fields: { givenName: account.givenName, familyName: account.surname, positionTitle: account.jobTitle, workEmail: account.mail, ...(account.department ? { branch: account.department } : {}) },
            foundBySeededUser: findsInternal, changeOutcome: "refused", archiveOutcome: "refused",
            ...(planned.kind === "title-change" ? { afterDirectoryChange: { positionTitle: plan.titleChange.newTitle } } : {}),
          },
          backends,
        }));
      }
      case 11: return planned.kind === "retired-role"
        ? [{ ...base, rolesSeen: rolesSeen(user, focusPerson!), backends }]
        : [{ ...base, list: [{ filter: { kind: "organisation" }, expected: visibleOrganisationIds(user) }], backends }];
      default: throw new Error(`register-key-unknown-item ${planned.frItem}`);
    }
  };

  const entries = plan.cases.flatMap((planned) => planned.testUsers.flatMap((profile) => {
    const resolved = resolveTestUser(profile, inputs.users as readonly RecordPerson[], plan);
    return entriesFor(planned, userOf.get(resolved.hubUserId)!);
  }));

  return {
    packVersion: inputs.packVersion,
    generatedFrom: { recordsSeedSha256: inputs.recordsSeedSha256, identitySeedSha256: inputs.identitySeedSha256 },
    simulatedMarking: "SIMULATED DATA",
    entries,
  };
}
