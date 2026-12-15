// F-051 (FR-030): the theme answer key. For each case and the seeded user who tests it, what Home, the header and the
// count read must show, worked out under F-006's rule (access-answer-key.ts `userSeesRecord`) from the records seed.
// Test material only: never loaded into the hub, the web bundle or a mock.
import { grantCoversTable, ROLE_RIGHTS } from "../../packages/access-model/role-rights";
import { allowedItemKeys, type HubRoleId, type NavigationSettingRow } from "../../packages/navigation-catalogue";
import { userSeesRecord } from "./access-answer-key";
import { familiesUser, type FamiliesPlan, type FamiliesProfileKey } from "./families-items";
import type { MockSeedItem } from "./seed-access";
import type { SeededHubUserEntry } from "./seeded-users";

export interface FamiliesKeyEntry {
  caseId: string;
  profile: FamiliesProfileKey;
  kind: "home-tiles" | "greeting" | "header-controls" | "org-type-counts" | "home-rows";
  tests: string[];
  expected: Record<string, unknown>;
}

export interface FamiliesAnswerKey { packVersion: string; simulated: true; referenceDate: string; entries: FamiliesKeyEntry[] }

export interface CountBlock { total: number; groups: Array<{ typeName: string; count: number }> }

export interface FamiliesKeyInputs {
  packVersion: string;
  plan: FamiliesPlan;
  users: readonly SeededHubUserEntry[];
  /** The first name of each hub account, by hub user id. */
  givenNames: ReadonlyMap<string, string>;
  navigation: readonly NavigationSettingRow[];
  records: readonly MockSeedItem[];
}

const NO_TYPE = "No type set";
const ARCHIVED = 1;

/** The four tiles of data-model.md section 2.3, in page order, with the navigation item each needs. */
const TILES = [
  ["log-an-interaction", "interactions"],
  ["prepare-a-briefing", "briefings"],
  ["check-commitments", "my-commitments"],
  ["find-a-stakeholder", "stakeholders"],
] as const;

/** The pages merged features have registered a screen for: the register's, and F-016's interactions. */
const MERGED_PAGES = ["stakeholders", "organisations", "interactions"];

/** Whether any of the user's roles may create business records, by F-006's rights table. */
export function mayCreateRecords(user: { roles: readonly string[] }): boolean {
  // A grant about one table only (saved views, F-027) says nothing about creating business records.
  return user.roles.some((role) => ROLE_RIGHTS[role as keyof typeof ROLE_RIGHTS]?.create
    .some((grant) => grant.kindClass === "business" && grantCoversTable(grant, undefined)));
}

const HOME_ROWS =["due-soon", "recent-changes", "to-confirm", "needs-attention", "open-risks"] as const;

interface Held { row: Record<string, unknown>; scope: string; sensitivity: MockSeedItem["sensitivity"] }

function rowsOf(records: readonly MockSeedItem[], entitySet: string): Held[] {
  return records
    .filter((record) => record.mockSeedForm?.["@srih.entitySet"] === entitySet)
    .map((record) => ({ row: record.mockSeedForm as Record<string, unknown>, scope: record.scope, sensitivity: record.sensitivity }));
}

/** Counts by type name, largest first then by name, as the count door sorts its groups. */
function blockOf(typeNames: readonly string[]): CountBlock {
  const counts = new Map<string, number>();
  for (const name of typeNames) counts.set(name, (counts.get(name) ?? 0) + 1);
  const groups = [...counts].map(([typeName, count]) => ({ typeName, count }));
  groups.sort((first, second) => second.count - first.count || first.typeName.localeCompare(second.typeName));
  return { total: typeNames.length, groups };
}

/** What one user's count read must answer: only records the user may open, archived ones left out. */
export function organisationTypeCountsFor(user: SeededHubUserEntry, records: readonly MockSeedItem[]):{ stakeholders: CountBlock; organisations: CountBlock } {
  const sees = (entitySet: string, held: Held) => userSeesRecord(user, entitySet, held.scope, held.sensitivity);
  const categories = rowsOf(records, "srih_categories");
  const typeParent = categories.find((held) => held.row.srih_name === "Organisation type" && !held.row._srih_parent_value)?.row.srih_categoryid;
  const typeNames = new Map(categories
    .filter((held) => held.row._srih_parent_value === typeParent && sees("srih_categories", held))
    .map((held) => [String(held.row.srih_categoryid), String(held.row.srih_name)]));

  const openable = rowsOf(records, "accounts").filter((held) => sees("accounts", held));
  const organisationById = new Map(openable.map((held) => [String(held.row.accountid), held]));
  const typeOf = (organisation: Held | undefined) => typeNames.get(String(organisation?.row.srih_organisationtype)) ?? NO_TYPE;

  const people = rowsOf(records, "contacts").filter((held) => held.row.statecode !== ARCHIVED && sees("contacts", held));
  return {
    stakeholders: blockOf(people.map((person) => typeOf(organisationById.get(String(person.row._parentcustomerid_value))))),
    organisations: blockOf(openable.filter((held) => held.row.statecode !== ARCHIVED).map(typeOf)),
  };
}

export function createFamiliesAnswerKey(inputs: FamiliesKeyInputs): FamiliesAnswerKey {
  const { plan, users } = inputs;
  const entries: FamiliesKeyEntry[] = [];
  const add = (caseId: string, profile: FamiliesProfileKey, kind: FamiliesKeyEntry["kind"], expected: Record<string, unknown>) =>
    entries.push({ caseId, profile, kind, tests: plan.testsByKind[kind], expected });

  for (const profile of Object.keys(plan.testUserProfiles) as FamiliesProfileKey[]) {
    const user = familiesUser(plan, profile, users);
    const allowed = new Set<string>(allowedItemKeys(user.roles as HubRoleId[], inputs.navigation));
    for (const registrations of ["merged-only", "all-four-test-pages"] as const) {
      // Logging is a create, so its tile is there only for a role that may create (FR-040).
      const shown = TILES.filter(([tile, item]) => allowed.has(item) && (registrations !== "merged-only" || MERGED_PAGES.includes(item))
        && (tile !== "log-an-interaction" || mayCreateRecords(user))).map(([tile]) => tile);
      const absent = TILES.map(([tile]) => tile).filter((tile) => !shown.includes(tile));
      const caseId = `FAM-HOME-TILES-${registrations === "merged-only" ? "MERGED" : "ALL"}`;
      add(caseId, profile, "home-tiles", { registrations, shown, absent, hero: shown.includes("log-an-interaction") });
    }
    // A user who may not open the register is refused (403) and has no counts to expect.
    if (profile === "no-register") continue;
    const counts = organisationTypeCountsFor(user, inputs.records);
    add(profile === "register-no-records" ? "FAM-ORGTYPE-NONE" : "FAM-ORGTYPE-1", profile, "org-type-counts", counts);
  }

  const greeted = familiesUser(plan, plan.greetingProfile, users);
  const firstName = inputs.givenNames.get(greeted.hubUserId);
  if (!firstName) throw new Error("families-greeting-user-has-no-first-name");
  for (const greeting of plan.greetings) {
    add(greeting.caseId, plan.greetingProfile, "greeting", { clock: greeting.clock, greeting: `${greeting.words}, ${firstName}` });
  }

  const controls = [
    ["none-registered", ["search"]],
    ["ask-registered", ["search", "ask"]],
    ["capture-registered", ["search", "capture-inbox"]],
  ] as const;
  for (const [switchState, shown] of controls) add("FAM-HDRCTL-1", plan.greetingProfile, "header-controls", { switchState, shown: [...shown] });

  // A test card is registered in the "Due soon" row only; allowed it draws two items, refused it draws nothing.
  for (const registrations of ["none", "test-card-allowed", "test-card-refused"] as const) {
    const rows = HOME_ROWS.map((row) => {
      const drawn = registrations === "test-card-allowed" && row === "due-soon";
      return { row, state: drawn ? "cards" : "empty-state", itemCount: drawn ? 2 : 0 };
    });
    add(`FAM-HOME-ROWS-${registrations === "none" ? "NONE" : registrations === "test-card-allowed" ? "ALLOWED" : "REFUSED"}`, plan.greetingProfile, "home-rows", { registrations, rows });
  }

  return { packVersion: inputs.packVersion, simulated: true, referenceDate: plan.referenceDate, entries };
}
