// T026 (T-GEN-01, T-GEN-02; FR-019, FR-033, SIM-DAT-04): there is one set of hub users. seeded-users.ts only loads
// the generated file; every person of F-043's simulation cast and every F-008 staff account names a seeded hub user
// and a scope of the four-value vocabulary; a stray user or scope fails the reconcile step, naming it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/derive-seeded-hub-users";
import {
  SIMULATION_SCOPE_LABELS, simulationCastProblems, staffAccountProblems, type IdentityAccount,
} from "../../data/synthetic/reconcile-user-sets";
import type { MockSeed } from "../../data/synthetic/seed-access";
import type { SimulationPerson } from "../../data/synthetic/simulation-cast";
import type { StaffAccount } from "../../data/synthetic/pack-additions-types";

const ROLE_IDS = (JSON.parse(readFileSync("specs/006-access-model/contracts/role-identifiers.json", "utf8")) as { roles: Array<{ id: string }> }).roles.map((role) => role.id);
const FOUR_SCOPES = ["network", "retail-facing", "hub-wide", "network-and-retail-facing"];

const users = () => (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const identityAccounts = (): IdentityAccount[] => (JSON.parse(readFileSync("data/synthetic/seeds/sys-001.json", "utf8")) as MockSeed).records
  .filter((record) => record.itemKind === "user")
  .map((record) => ({ itemId: record.itemId, objectId: String(record.realInterfaceForm.id), accountKind: String(record.accountKind), mail: String(record.realInterfaceForm.mail) }));
const staffAccounts = () => (JSON.parse(readFileSync("data/synthetic/generated/pack-additions.json", "utf8")) as { staffAccounts: StaffAccount[] }).staffAccounts;
const castPeople = () => (JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as { people: SimulationPerson[] }).people;

describe("T-GEN-02 seeded-users.ts holds no literal user", () => {
  it("only loads the generated file: no hub user id, no persona row and no clearance literal in its text", () => {
    const text = readFileSync("data/synthetic/seeded-users.ts", "utf8");
    expect(text).toContain("generated/seeded-hub-users.json");
    expect(text).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
    expect(text).not.toMatch(/personaId:\s*"SEED-USER-/);
    expect(text).not.toMatch(/clearance:\s*"(general|sensitive|restricted)"/);
  });
});

describe("T-GEN-02 F-043's simulation cast is reconciled to the identity seed", () => {
  it("maps every person to a seeded hub user (client side) or a Gov-Sim account (government side), and every scope label to the four values", () => {
    expect(simulationCastProblems(castPeople(), users(), identityAccounts())).toEqual([]);
    for (const value of Object.values(SIMULATION_SCOPE_LABELS)) expect(FOUR_SCOPES).toContain(value);
  });

  it("fails naming a stray client person with no seeded hub user", () => {
    const stray = { ...castPeople().find((person) => person.side === "client")!, personId: "PERSON-999", role: "engager" as const, address: "sim.stray99@evo-sim.example" };
    expect(simulationCastProblems([...castPeople(), stray], users(), identityAccounts())).toEqual(expect.arrayContaining([expect.stringContaining("PERSON-999")]));
  });

  it("fails naming a scope label outside the identity seed's vocabulary", () => {
    const odd = { ...castPeople()[1], scope: "stakeholder:marketing" };
    expect(simulationCastProblems([odd, ...castPeople().slice(2)], users(), identityAccounts())).toEqual(expect.arrayContaining([expect.stringContaining("stakeholder:marketing")]));
  });
});

describe("T-GEN-02 F-008's staff accounts are reconciled to the identity seed (FR-019; tasks feedback 2 item 3)", () => {
  it("names a role of role-identifiers.json, a distinct hub_user_active account holding that role, and its seeded scope", () => {
    const staff = staffAccounts();
    expect(staff).toHaveLength(8);
    expect(staffAccountProblems(staff, users(), identityAccounts())).toEqual([]);
    const accounts = identityAccounts();
    for (const account of staff) {
      expect(ROLE_IDS, account.personId).toContain(account.persona);
      const directoryAccount = accounts.find((candidate) => candidate.itemId === account.directoryId);
      expect(directoryAccount?.accountKind, account.personId).toBe("hub_user_active");
      const user = users().find((candidate) => candidate.hubUserId === directoryAccount?.objectId);
      expect(user?.roles, account.personId).toContain(account.persona);
      const expectedScope = user && user.scopes.length === 1 ? user.scopes[0] : "none";
      expect(account.scope, account.personId).toBe(expectedScope);
    }
    expect(new Set(staff.map((account) => account.directoryId)).size).toBe(8);
    expect(staff.filter((account) => account.persona === "support_admin").every((account) => account.scope === "none")).toBe(true);
  });

  it("fails naming a persona that is not on the role list (ust_support_admin)", () => {
    const staff = staffAccounts().map((account, index) => (index === 0 ? { ...account, persona: "ust_support_admin" as StaffAccount["persona"] } : account));
    expect(staffAccountProblems(staff, users(), identityAccounts())).toEqual(expect.arrayContaining([expect.stringContaining("ust_support_admin")]));
  });

  it("fails naming a directory id the seed does not hold", () => {
    const staff = staffAccounts().map((account, index) => (index === 0 ? { ...account, directoryId: "DIR-SIM-UST-SUPPORT-01" } : account));
    expect(staffAccountProblems(staff, users(), identityAccounts())).toEqual(expect.arrayContaining([expect.stringContaining("DIR-SIM-UST-SUPPORT-01")]));
  });

  it("fails naming a scope label outside the vocabulary (stakeholder:general, hub)", () => {
    for (const label of ["stakeholder:general", "hub"]) {
      const staff = staffAccounts().map((account, index) => (index === 0 ? { ...account, scope: label } : account));
      expect(staffAccountProblems(staff, users(), identityAccounts()), label).toEqual(expect.arrayContaining([expect.stringContaining(label)]));
    }
  });

  it("fails when a scope differs from the one the seed gives the user", () => {
    const accounts = identityAccounts();
    const retailEngager = staffAccounts().findIndex((account) => {
      const objectId = accounts.find((candidate) => candidate.itemId === account.directoryId)?.objectId;
      return users().find((user) => user.hubUserId === objectId)?.scopes.join() === "retail-facing";
    });
    const index = retailEngager >= 0 ? retailEngager : staffAccounts().findIndex((account) => account.scope === "network");
    const wrong = retailEngager >= 0 ? "network" : "retail-facing";
    const staff = staffAccounts().map((account, position) => (position === index ? { ...account, scope: wrong } : account));
    expect(staffAccountProblems(staff, users(), identityAccounts())).toEqual(expect.arrayContaining([expect.stringContaining(staff[index].personId)]));
  });
});
