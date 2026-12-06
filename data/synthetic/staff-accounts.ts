// Role-only staff accounts for the F-008 pack additions (FR-037, FR-034, P-F008-01), reconciled to the identity seed
// by F-006 (T034; FR-019; tasks feedback 2 item 3): each account keeps its role label and persona, and takes its
// directory id and scope from a seeded hub user who holds that role. No personal name, no model-written text,
// nothing random (SYN-PRN-01, SYN-PRN-03).
import { accessSettingsOfRows } from "./access-settings-seed";
import { deriveSeededHubUsers, directoryRecordsOfItems } from "./derive-seeded-hub-users";
import type { StaffAccount, StaffPersona } from "./pack-additions-types";
import { staffScopeOf, type IdentityAccount } from "./reconcile-user-sets";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem } from "./types";

interface StaffTemplate {
  personId: string;
  persona: StaffPersona;
  roleLabel: string;
}

// Counts follow research R-13 (SIM 6.2): support administrators 2, approvers 2, compliance reviewer 1,
// hub administrator 1, and 2 engagers who act as the users of events.
const STAFF_TEMPLATES: readonly StaffTemplate[] = [
  { personId: "STAFF-UST-SUPPORT-01", persona: "support_admin", roleLabel: "Support administrator 1" },
  { personId: "STAFF-UST-SUPPORT-02", persona: "support_admin", roleLabel: "Support administrator 2" },
  { personId: "STAFF-APPROVER-01", persona: "approver", roleLabel: "Approver 1" },
  { personId: "STAFF-APPROVER-02", persona: "approver", roleLabel: "Approver 2" },
  { personId: "STAFF-COMPLIANCE-01", persona: "compliance_reviewer", roleLabel: "Compliance reviewer 1" },
  { personId: "STAFF-HUB-ADMIN-01", persona: "hub_administrator", roleLabel: "Hub administrator 1" },
  { personId: "STAFF-ENGAGER-01", persona: "engager", roleLabel: "Engager 1" },
  { personId: "STAFF-ENGAGER-02", persona: "engager", roleLabel: "Engager 2" },
];

/**
 * The eight staff accounts, always the same for the same seed. Each takes the hub_user_active account with the lowest
 * item id whose seeded user holds the template's role and that no earlier template took; its scope is that user's
 * team scope, or `none` when the user holds no single team scope (the support administrators, the hub
 * administrator and the compliance reviewer hold none).
 */
export function createStaffAccounts(users: readonly SeededHubUserEntry[], accounts: readonly Pick<IdentityAccount, "itemId" | "objectId" | "accountKind">[]): StaffAccount[] {
  const userOf = new Map(users.map((user) => [user.hubUserId, user]));
  const active = accounts.filter((account) => account.accountKind === "hub_user_active").sort((first, second) => first.itemId.localeCompare(second.itemId));
  const taken = new Set<string>();
  return STAFF_TEMPLATES.map((template) => {
    const account = active.find((candidate) => !taken.has(candidate.itemId) && userOf.get(candidate.objectId)?.roles.includes(template.persona));
    if (!account) throw new Error(`staff-account-no-seeded-user ${template.personId} ${template.persona}`);
    taken.add(account.itemId);
    return { ...template, directoryId: account.itemId, scope: staffScopeOf(userOf.get(account.objectId)!), simulatedMarking: true as const };
  });
}

/** The staff accounts of a built pack, from its directory items and its access setting rows. */
export function staffAccountsOfPackItems(items: readonly PackItem[]): StaffAccount[] {
  const users = deriveSeededHubUsers(directoryRecordsOfItems(items), accessSettingsOfRows(items));
  const accounts = items.filter((item) => item.directory?.itemKind === "user")
    .map((item) => ({ itemId: item.itemId, objectId: String(item.realInterfaceForm.id), accountKind: item.directory?.accountKind ?? "" }));
  return createStaffAccounts(users, accounts);
}
