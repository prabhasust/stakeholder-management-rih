// F-014 T015 (TS-20 module part; FR-016, DEC-F014-07, FR-026): Roles seen on a person page, worked out from the links
// the user may open. For each answer-key Roles seen entry (FR-030 items 4 and 11) and its seeded user, the module gives
// each role with its count, last date and whether it is retired: a link on a draft interaction, a link the user may not
// open and a link on an interaction the user may not open are not counted; two links with the same role on one
// interaction count twice (DEC-F014-07); a retired role is still shown, marked retired.
//
// The rows are the records seed's, kept to what the user may open under F-006's rule (as the key generator does).
import { describe, expect, it } from "vitest";
import { rolesSeenOf, type RoleRow } from "../../services/bff/src/register/roles-seen";
import type { InteractionRow, LinkRow } from "../../services/bff/src/register/linked-records";
import { keyEntries, seedRow, seedTable, userMayOpen, type KeyEntry, type SeedRow } from "../support/register-doors";

const asLink = (seed: SeedRow): LinkRow => ({
  id: seed.id, person: String(seed.row._srih_person_value), artefact: String(seed.row._srih_artefact_value),
  role: (seed.row._srih_role_value as string | undefined) ?? null, linkDate: (seed.row.srih_linkdate as string | undefined) ?? null,
});
const asInteraction = (seed: SeedRow): InteractionRow => ({ id: seed.id, status: (seed.row.srih_status as string | undefined) ?? null });
const asRole = (seed: SeedRow): RoleRow => ({ id: seed.id, name: (seed.row.srih_name as string | undefined) ?? null, active: seed.row.srih_active !== false });

/**
 * What the module is given for one person and one user: the visible links, interactions and every role row. A person the
 * user may not open has no page for that user, so no link is given (FR-002; the page test checks the 404 and the empty key).
 */
function inputsFor(entry: KeyEntry) {
  const person = entry.rolesSeen!.person;
  const personRow = seedRow(person);
  const mayOpenPerson = personRow !== undefined && userMayOpen(entry.seededUser, personRow);
  const links = seedTable("srih_links").filter((row) => mayOpenPerson && row.row._srih_person_value === person && userMayOpen(entry.seededUser, row)).map(asLink);
  const interactions = seedTable("srih_interactions").filter((row) => userMayOpen(entry.seededUser, row)).map(asInteraction);
  const roles = new Map(seedTable("srih_roles").map((row) => [row.id, asRole(row)]));
  return { links, interactions, roles };
}

const rolesSeenEntries = () => keyEntries().filter((entry) => entry.rolesSeen !== undefined);
const sortedByRole = <T extends { roleId: string }>(roles: readonly T[]) => [...roles].sort((a, b) => a.roleId.localeCompare(b.roleId));

describe("TS-20 Roles seen (FR-016)", () => {
  it("fr_016 the key holds Roles seen entries, including a retired role and two links on one meeting", () => {
    const entries = rolesSeenEntries();
    expect(entries.length).toBeGreaterThan(0);
    expect(entries.some((entry) => entry.rolesSeen!.roles.some((role) => role.retired))).toBe(true);
    expect(entries.some((entry) => entry.caseId === "REG-4-2")).toBe(true);
  });

  it("fr_016 for every key entry and seeded user, role, count, last date and retired equal the key", () => {
    const differences = rolesSeenEntries().flatMap((entry) => {
      const { links, interactions, roles } = inputsFor(entry);
      const shown = sortedByRole(rolesSeenOf(links, interactions, roles)).map(({ roleId, count, lastDate, retired }) => ({ roleId, count, lastDate, retired }));
      // The key file keeps its keys in alphabetical order, so both sides are put in one field order before comparing.
      const expected = sortedByRole(entry.rolesSeen!.roles).map(({ roleId, count, lastDate, retired }) => ({ roleId, count, lastDate, retired }));
      return JSON.stringify(shown) === JSON.stringify(expected) ? [] : [`${entry.caseId} ${entry.seededUser}: ${JSON.stringify(shown)} != ${JSON.stringify(expected)}`];
    });
    expect(differences).toEqual([]);
  });

  it("fr_016 each role carries its name from the role list, and a retired role is marked retired, not left out", () => {
    for (const entry of rolesSeenEntries()) {
      const { links, interactions, roles } = inputsFor(entry);
      for (const role of rolesSeenOf(links, interactions, roles)) {
        expect(role.roleName, entry.caseId).toBe(roles.get(role.roleId)?.name);
        expect(role.retired, entry.caseId).toBe(roles.get(role.roleId)?.active === false);
      }
    }
  });

  it("fr_016 a link on a draft interaction is not counted", () => {
    const entry = keyEntries().find((candidate) => candidate.caseId === "REG-4-3")!;
    const { links, interactions, roles } = inputsFor(entry);
    const drafts = new Set(interactions.filter((interaction) => interaction.status === "draft").map((interaction) => interaction.id));
    expect(links.some((link) => drafts.has(link.artefact))).toBe(true);
    for (const role of rolesSeenOf(links, interactions, roles)) {
      const counted = links.filter((link) => link.role === role.roleId && !drafts.has(link.artefact));
      expect(role.count).toBe(counted.length);
    }
  });

  it("dec_f014_07 two links with the same role on one interaction count as two", () => {
    const entry = rolesSeenEntries()[0];
    const { links, interactions, roles } = inputsFor(entry);
    const first = links.find((link) => interactions.some((interaction) => interaction.id === link.artefact && interaction.status === "confirmed"));
    expect(first).toBeDefined();
    const twice = [first!, { ...first!, id: `${first!.id}-again` }];
    const shown = rolesSeenOf(twice, interactions, roles).find((role) => role.roleId === first!.role);
    expect(shown?.count).toBe(2);
  });

  it("fr_002 a link on an interaction the user may not open is not counted", () => {
    const entry = rolesSeenEntries()[0];
    const { links, roles } = inputsFor(entry);
    expect(links.length).toBeGreaterThan(0);
    expect(rolesSeenOf(links, [], roles)).toEqual([]);
  });
});
