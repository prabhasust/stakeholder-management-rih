// The reconcile step for user sets (T034; FR-019, FR-033, SIM-DAT-04): there is one set of hub users, the seeded hub
// users the identity seed gives. F-043's simulation cast and F-008's staff accounts must each name only users and
// scopes that set holds. Each function returns the problems it finds, each naming the stray user or label; an empty
// list means the set reconciles. The generator stops on any problem.
import type { SeededHubUserEntry } from "./seeded-users";
import type { SimulationPerson } from "./simulation-cast";
import type { StaffAccount } from "./pack-additions-types";

/** One account of the identity seed (sys-001), as the reconcile step reads it. */
export interface IdentityAccount { itemId: string; objectId: string; accountKind: string; mail: string }

/**
 * F-043's scope labels in the four-value vocabulary of decision D1 (**Proposal**, recorded in implementation-notes):
 * a team label keeps its team; `stakeholder:engagement` is the engagement team's, which is the network team; a label
 * that names no team (`policy`, `general`, `restricted`) is hub-wide.
 */
export const SIMULATION_SCOPE_LABELS: Readonly<Record<string, string>> = {
  "stakeholder:network": "network",
  "stakeholder:retail-facing": "retail-facing",
  "stakeholder:engagement": "network",
  "stakeholder:policy": "hub-wide",
  "stakeholder:general": "hub-wide",
  "stakeholder:restricted": "hub-wide",
};

/**
 * How a client person of the cast names the seeded user it stands for: its role picks the seeded users who hold the
 * matching role (or persona), and its address `sim.<key><NN>@…` picks the NN-th of them in hub user id order.
 */
const CLIENT_ROLE_MATCH: Readonly<Record<string, { addressKey: string; holds: (user: SeededHubUserEntry) => boolean }>> = {
  engager: { addressKey: "engager", holds: (user) => user.roles.includes("engager") },
  approver: { addressKey: "approver", holds: (user) => user.roles.includes("approver") },
  "pam-approver": { addressKey: "approver", holds: (user) => user.roles.includes("approver") },
  "support-administrator": { addressKey: "support", holds: (user) => user.roles.includes("support_admin") },
  "retail-probe-user": { addressKey: "retail", holds: (user) => user.personaKey === "retail-side-probe-user" },
};

const CLIENT_ADDRESS = /^sim\.([a-z]+)([0-9]{2})@/;
const OFFICIAL_ADDRESS = /^official\.([0-9]{3})@/;

/** The seeded hub user a client person of the cast stands for, or undefined when it names none. */
export function seededUserOfCastPerson(person: SimulationPerson, users: readonly SeededHubUserEntry[]): SeededHubUserEntry | undefined {
  const match = CLIENT_ROLE_MATCH[person.role];
  const address = CLIENT_ADDRESS.exec(person.address);
  if (!match || !address || address[1] !== match.addressKey) return undefined;
  const holders = users.filter(match.holds).sort((first, second) => first.hubUserId.localeCompare(second.hubUserId));
  return holders[Number(address[2]) - 1];
}

/**
 * F-009 CR-F009-05: a person added to the cast from the directory is named by its identity-seed account's address. A
 * directory change user needs only that account; a support administrator's account must also be a seeded hub user who
 * holds the support administrator role.
 */
function isDirectoryAddition(person: SimulationPerson, users: readonly SeededHubUserEntry[], accounts: readonly IdentityAccount[]): boolean {
  const account = accounts.find((candidate) => candidate.mail === person.address);
  if (!account) return false;
  if (person.role === "directory-change-user") return true;
  if (person.role !== "support-administrator") return false;
  return users.some((user) => user.hubUserId === account.objectId && user.roles.includes("support_admin"));
}

/** What is wrong with the simulation cast against the identity seed: a person with no account, or a scope label outside D1. */
export function simulationCastProblems(people: readonly SimulationPerson[], users: readonly SeededHubUserEntry[], accounts: readonly IdentityAccount[]): string[] {
  const mailboxes = accounts.filter((account) => account.accountKind === "gov_sim_mailbox").length;
  const problems: string[] = [];
  for (const person of people) {
    if (!(person.scope in SIMULATION_SCOPE_LABELS)) problems.push(`scope label outside the vocabulary ${person.scope} (${person.personId})`);
    const reconciles = seededUserOfCastPerson(person, users) !== undefined || isDirectoryAddition(person, users, accounts);
    if (person.side === "client" && !reconciles) problems.push(`no seeded hub user for ${person.personId} (${person.role})`);
    if (person.side === "government") {
      const number = OFFICIAL_ADDRESS.exec(person.address);
      if (!number || Number(number[1]) > mailboxes) problems.push(`no Gov-Sim mailbox account for ${person.personId}`);
    }
  }
  return problems;
}

/** The scope a staff account must carry: the user's one team scope, or `none` when it holds no single team scope. */
export function staffScopeOf(user: SeededHubUserEntry): string {
  return user.scopes.length === 1 ? user.scopes[0] : "none";
}

const ROLE_IDS = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];

/** What is wrong with F-008's staff accounts against the identity seed, each problem naming the account and the stray value. */
export function staffAccountProblems(staff: readonly StaffAccount[], users: readonly SeededHubUserEntry[], accounts: readonly IdentityAccount[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const account of staff) {
    if (!ROLE_IDS.includes(account.persona)) problems.push(`${account.personId}: persona not on the role list ${account.persona}`);
    if (seen.has(account.directoryId)) problems.push(`${account.personId}: directory id used twice ${account.directoryId}`);
    seen.add(account.directoryId);
    const directoryAccount = accounts.find((candidate) => candidate.itemId === account.directoryId && candidate.accountKind === "hub_user_active");
    const user = directoryAccount ? users.find((candidate) => candidate.hubUserId === directoryAccount.objectId) : undefined;
    if (!user) {
      problems.push(`${account.personId}: no hub_user_active account ${account.directoryId}`);
      continue;
    }
    if (!user.roles.includes(account.persona)) problems.push(`${account.personId}: ${account.directoryId} does not hold ${account.persona}`);
    if (account.scope !== staffScopeOf(user)) problems.push(`${account.personId}: scope ${account.scope}, the seed gives ${staffScopeOf(user)}`);
  }
  return problems;
}
