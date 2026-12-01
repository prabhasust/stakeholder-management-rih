// Small synthetic identity seed for tests that run before the real seed exists (T008; FR-004, FR-032, NFR-003).
// The file is written to a temporary folder, never under data/synthetic/seeds/, so the review check does not apply.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const EVO_SIM_TENANT_ID = "0e5a1000-0000-5000-8000-000000000001";
export const GOV_SIM_TENANT_ID = "0e5a1000-0000-5000-8000-000000000002";
export const HUB_GROUP_ID = "0e5a1000-0000-5000-8000-0000000000c1";
export const OTHER_HUB_GROUP_ID = "0e5a1000-0000-5000-8000-0000000000c2";
export const NON_HUB_GROUP_ID = "0e5a1000-0000-5000-8000-0000000000c3";

type AccountKind = "hub_user_active" | "no_hub_group" | "disabled_leaver" | "gov_sim_mailbox";

interface MiniAccount {
  number: number;
  kind: AccountKind;
  tenantKey: "evo-sim" | "gov-sim";
  accountEnabled: boolean;
  leftOffsetDays: number | null;
  groupId: string | null;
}

const ACCOUNTS: readonly MiniAccount[] = [
  { number: 1, kind: "hub_user_active", tenantKey: "evo-sim", accountEnabled: true, leftOffsetDays: null, groupId: HUB_GROUP_ID },
  { number: 2, kind: "no_hub_group", tenantKey: "evo-sim", accountEnabled: true, leftOffsetDays: null, groupId: NON_HUB_GROUP_ID },
  { number: 3, kind: "disabled_leaver", tenantKey: "evo-sim", accountEnabled: false, leftOffsetDays: -30, groupId: HUB_GROUP_ID },
  { number: 4, kind: "gov_sim_mailbox", tenantKey: "gov-sim", accountEnabled: true, leftOffsetDays: null, groupId: null },
];

/** Object identifier of a fixture account; the shape is the one the seed schema asks for. */
export function miniAccountObjectId(number: number): string {
  return `0e5a1000-0000-5000-8000-0000000001${String(number).padStart(2, "0")}`;
}

/** The pack version is read each time, so the fixture follows the pack when it moves to 1.1.0. */
function currentPackVersion(): string {
  const pack = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string };
  return pack.packVersion;
}

const accessMetadata = (tenantKey: "evo-sim" | "gov-sim") => ({
  scope: `directory:${tenantKey}`,
  sensitivity: "general",
  responsiblePersonId: "fixture-owner-01",
  permittedViewers: ["fixture-directory-admin"],
  dateOffset: 0,
  rebasingRuleId: "REBASE-FIXTURE",
  simulatedMarking: true,
});

function userRecord(account: MiniAccount) {
  const n = String(account.number).padStart(2, "0");
  const address = `test.user${n}@${account.tenantKey}.example`;
  const graphForm = {
    id: miniAccountObjectId(account.number),
    displayName: `Test User ${n}`,
    givenName: "Test",
    surname: `User ${n}`,
    userPrincipalName: address,
    mail: address,
    jobTitle: "Test Role",
    accountEnabled: account.accountEnabled,
  };
  return {
    itemId: `DIR-USER-${String(account.number).padStart(3, "0")}`,
    itemKind: "user",
    tenantKey: account.tenantKey,
    accountKind: account.kind,
    personaKey: null,
    storylineRole: null,
    joinedOffsetDays: -45,
    leftOffsetDays: account.leftOffsetDays,
    ...accessMetadata(account.tenantKey),
    realInterfaceForm: graphForm,
    mockSeedForm: graphForm,
    dataClass: "general-personal",
  };
}

function groupRecord(number: number, groupId: string, name: string) {
  const graphForm = { id: groupId, displayName: name };
  return {
    itemId: `DIR-GROUP-${String(number).padStart(3, "0")}`,
    itemKind: "group",
    tenantKey: "evo-sim",
    ...accessMetadata("evo-sim"),
    realInterfaceForm: graphForm,
    mockSeedForm: graphForm,
    dataClass: "general",
  };
}

function membershipRecord(number: number, groupId: string, memberId: string) {
  const form = { groupObjectId: groupId, memberObjectId: memberId };
  return {
    itemId: `DIR-MEMBER-${String(number).padStart(3, "0")}`,
    itemKind: "membership",
    tenantKey: "evo-sim",
    ...accessMetadata("evo-sim"),
    realInterfaceForm: form,
    mockSeedForm: form,
    dataClass: "general",
  };
}

/** Builds the seed in memory: one account of each kind, three groups, one membership per member. */
export function buildMiniIdentitySeed() {
  const memberships = ACCOUNTS.filter((account) => account.groupId !== null).map((account, index) =>
    membershipRecord(index + 1, account.groupId as string, miniAccountObjectId(account.number)),
  );
  return {
    seedName: "sys-001",
    packId: "srih-f003-synthetic-pack",
    generationId: "GEN-000",
    packVersion: currentPackVersion(),
    targetSysId: "SYS-001",
    targetConId: "CON-01",
    marker: "SIMULATED DATA",
    tenants: [
      { tenantKey: "evo-sim", tenantId: EVO_SIM_TENANT_ID, mailDomain: "evo-sim.example" },
      { tenantKey: "gov-sim", tenantId: GOV_SIM_TENANT_ID, mailDomain: "gov-sim.example" },
    ],
    nameScreening: { status: "not_screened", listKind: null, checkedOn: null },
    records: [
      ...ACCOUNTS.map(userRecord),
      groupRecord(1, HUB_GROUP_ID, "SIM Fixture Hub Group"),
      groupRecord(2, OTHER_HUB_GROUP_ID, "SIM Fixture Second Hub Group"),
      groupRecord(3, NON_HUB_GROUP_ID, "SIM Fixture Others"),
      ...memberships,
    ],
  };
}

/** Writes the seed to a new temporary folder and returns the path of the file. */
export function writeMiniIdentitySeed(): string {
  const folder = mkdtempSync(join(tmpdir(), "srih-mini-identity-seed-"));
  const seedPath = join(folder, "sys-001.json");
  writeFileSync(seedPath, JSON.stringify(buildMiniIdentitySeed(), null, 2));
  return seedPath;
}
