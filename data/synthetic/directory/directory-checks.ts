// The checks the directory records must pass before anything is written (plan.md step 3; FR-025, FR-029, FR-030, FR-032,
// SYN-CHK-15, SYN-CHK-16). A failure stops generation: the fix is in the generator or its configuration, never by hand.
import type { PackItem } from "../types";
import { validatePackSafety } from "../validate-safety";

export interface DirectoryConfig {
  configVersion: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  tenants: Array<{ tenantKey: "evo-sim" | "gov-sim"; tenantId: string; mailDomain: string }>;
  personas: Array<{ personaKey: string; simRow: number; accounts: number; alsoHeldByAccountsOf?: string; alsoHeldByCount?: number }>;
  storylineAccounts: Array<{
    roleKey: string;
    characterRow: number;
    accountKind: "hub_user_active" | "no_hub_group" | "disabled_leaver";
    hubGroupPersonaKeys: string[];
    joinedOffsetDays: number | null;
    leftOffsetDays: number | null;
  }>;
  nonHubGroup: { groupKey: string; characterRow: number };
  govSimMailboxAccounts: number;
  /** F-006: the team groups and where each account is placed (test configuration, A-04). Absent: none. */
  access?: AccessPlacementConfig;
}

type TeamScope = "network" | "retail-facing";
type Level = "general" | "sensitive" | "restricted";

/** One account's place: its clearance per team scope it holds, and any role group it holds beyond its persona's. */
export interface AccountPlacement {
  clearance: Partial<Record<TeamScope, Level>>;
  alsoInGroups?: string[];
}

/** F-006 (T029): the eight team groups and the placement of the accounts that hold a team scope. */
export interface AccessPlacementConfig {
  /** Which roles each persona group gives (data-model section 5, `identity.hubGroupRoles`). */
  personaRoles: Record<string, string[]>;
  scopeTeams: Array<{ groupKey: string; scope: TeamScope }>;
  owningTeams: Array<{ groupKey: string; scope: TeamScope; level: Level }>;
  /** In account order: the n-th entry of a persona's list places that persona's n-th account. */
  placements: Array<{ personaKey?: string; storylineRole?: string; accounts: AccountPlacement[] }>;
}

// What the specification fixes, so a changed configuration cannot make a wrong seed pass (FR-024, FR-025, SC-004).
const EVO_SIM_ACCOUNTS = 45;
const GOV_SIM_ACCOUNTS = 25;
const SIMULATED_IDENTIFIER = /^0e5a1000-0000-5000-8000-[0-9a-f]{12}$/;

interface UserForm { id: string; givenName: string; surname: string; userPrincipalName: string; mail: string; accountEnabled: boolean }
interface MembershipForm { groupObjectId: string; memberObjectId: string }
interface GroupForm { id: string; displayName: string }

/** Returns the identifiers of the checks that failed, in order. An empty list means the records may be written. */
export function failedDirectoryChecks(items: readonly PackItem[], config: DirectoryConfig, groupIdsByKey: Readonly<Record<string, string>> = {}): string[] {
  const failed: string[] = [];
  const check = (id: string, passed: boolean): void => { if (!passed) failed.push(id); };

  const users = items.filter((item) => item.directory?.itemKind === "user");
  const groups = items.filter((item) => item.directory?.itemKind === "group");
  const memberships = items.filter((item) => item.directory?.itemKind === "membership");
  const evoUsers = users.filter((item) => item.directory?.tenantKey === "evo-sim");
  const govUsers = users.filter((item) => item.directory?.tenantKey === "gov-sim");
  const form = (item: PackItem) => item.realInterfaceForm as unknown as UserForm;
  const kindOf = (item: PackItem) => item.directory?.accountKind;

  // DIR-CHK-01: counts.
  check("DIR-CHK-01", evoUsers.length === EVO_SIM_ACCOUNTS && govUsers.length === GOV_SIM_ACCOUNTS);

  // DIR-CHK-02: kinds, and that each kind matches what the account holds.
  const groupIdsOf = (userId: string) => memberships.map((item) => item.realInterfaceForm as unknown as MembershipForm).filter((link) => link.memberObjectId === userId).map((link) => link.groupObjectId);
  const hubGroupIds = new Set(groups.filter((item) => item.directory?.hubGroup === true).map((item) => (item.realInterfaceForm as unknown as GroupForm).id));
  const holdsHubGroup = (item: PackItem) => groupIdsOf(form(item).id).some((id) => hubGroupIds.has(id));
  check("DIR-CHK-02",
    evoUsers.filter((item) => kindOf(item) === "no_hub_group").length >= 1
    && evoUsers.filter((item) => kindOf(item) === "disabled_leaver").length === 1
    && govUsers.every((item) => kindOf(item) === "gov_sim_mailbox")
    && evoUsers.every((item) => ["hub_user_active", "no_hub_group", "disabled_leaver"].includes(kindOf(item) ?? ""))
    && evoUsers.every((item) => holdsHubGroup(item) === (kindOf(item) !== "no_hub_group"))
    && evoUsers.every((item) => form(item).accountEnabled === (kindOf(item) !== "disabled_leaver"))
    && govUsers.every((item) => groupIdsOf(form(item).id).length === 0));

  // DIR-CHK-03: every persona with accounts has one that can sign in.
  check("DIR-CHK-03", config.personas.filter((persona) => persona.accounts > 0).every((persona) =>
    evoUsers.some((item) => item.directory?.personaKey === persona.personaKey && kindOf(item) === "hub_user_active")));

  // DIR-CHK-04: the two simulation domains only, each tenant on its own.
  const domainOf = new Map(config.tenants.map((tenant) => [tenant.tenantKey, tenant.mailDomain]));
  check("DIR-CHK-04", users.every((item) => {
    const domain = domainOf.get(item.directory?.tenantKey ?? "evo-sim");
    return form(item).userPrincipalName.endsWith(`@${domain}`) && form(item).mail.endsWith(`@${domain}`) && /@(evo-sim|gov-sim)\.example$/.test(form(item).mail);
  }));

  // DIR-CHK-05: no government, financial or health identifier shape, and every item marked simulated.
  check("DIR-CHK-05", validatePackSafety({ items: [...items] }).isSafe && !/\b\d{9}\b|\b\d{11}\b/.test(JSON.stringify(items.map((item) => [item.realInterfaceForm, item.mockSeedForm]))));

  // DIR-CHK-06: scope, sensitivity, responsible person and viewers on every item (FR-026).
  check("DIR-CHK-06", items.every((item) => item.scope && item.sensitivity && item.directory?.responsiblePersonId && item.permittedViewers.length > 0));

  // DIR-CHK-07: every group name starts with the simulated-data marker.
  check("DIR-CHK-07", groups.length > 0 && groups.every((item) => String((item.realInterfaceForm as unknown as GroupForm).displayName).startsWith("SIM ")));

  // DIR-CHK-08: every membership names a seeded group and a seeded user of the same tenant.
  const groupIds = new Set(groups.map((item) => (item.realInterfaceForm as unknown as GroupForm).id));
  const tenantOfUser = new Map(users.map((item) => [form(item).id, item.directory?.tenantKey]));
  check("DIR-CHK-08", memberships.every((item) => {
    const link = item.realInterfaceForm as unknown as MembershipForm;
    return groupIds.has(link.groupObjectId) && tenantOfUser.has(link.memberObjectId) && tenantOfUser.get(link.memberObjectId) === item.directory?.tenantKey;
  }));

  // DIR-CHK-09: Entra ID refuses two accounts with one address, and no name pair is used twice.
  const unique = (values: string[]) => new Set(values).size === values.length;
  check("DIR-CHK-09",
    unique(users.map((item) => form(item).userPrincipalName))
    && unique(users.map((item) => form(item).mail))
    && unique(users.map((item) => `${form(item).givenName} ${form(item).surname}`))
    && unique(items.map((item) => item.itemId)));

  // DIR-CHK-10: identifiers have the simulated shape, so none is a real tenant or object identifier.
  check("DIR-CHK-10",
    config.tenants.every((tenant) => SIMULATED_IDENTIFIER.test(tenant.tenantId))
    && users.every((item) => SIMULATED_IDENTIFIER.test(form(item).id))
    && groups.every((item) => SIMULATED_IDENTIFIER.test((item.realInterfaceForm as unknown as GroupForm).id)));

  // DIR-CHK-11 (F-006): the team groups are only held by accounts that may sign in, and each account holds one
  // scope-team group per scope it holds and exactly one owning-team group of that scope (its clearance, FR-009).
  // A configuration with no `access` section places no team group, so there is nothing to check.
  check("DIR-CHK-11", !config.access || teamGroupsArePlaced(users, groupIdsOf, kindOf, form, config.access, groupIdsByKey, groupIds));

  return failed;
}

/** The DIR-CHK-11 rule. `groupIds` is the generator's group key to object id map. */
function teamGroupsArePlaced(
  users: readonly PackItem[],
  groupIdsOf: (userId: string) => string[],
  kindOf: (item: PackItem) => string | undefined,
  form: (item: PackItem) => UserForm,
  access: AccessPlacementConfig,
  groupIds: Readonly<Record<string, string>>,
  seededGroupIds: ReadonlySet<string>,
): boolean {
  const scopeTeamIds = new Map(access.scopeTeams.map((team) => [groupIds[team.groupKey], team.scope]));
  const owningTeamIds = new Map(access.owningTeams.map((team) => [groupIds[team.groupKey], team.scope]));
  if ([...scopeTeamIds.keys(), ...owningTeamIds.keys()].some((id) => id === undefined || !seededGroupIds.has(id))) return false;
  return users.every((item) => {
    const held = groupIdsOf(form(item).id);
    const scopes = held.flatMap((id) => (scopeTeamIds.has(id) ? [scopeTeamIds.get(id)] : []));
    const owning = held.flatMap((id) => (owningTeamIds.has(id) ? [owningTeamIds.get(id)] : []));
    if (kindOf(item) !== "hub_user_active") return scopes.length === 0 && owning.length === 0;
    return scopes.every((scope) => owning.filter((owned) => owned === scope).length === 1) && owning.length === scopes.length;
  });
}
