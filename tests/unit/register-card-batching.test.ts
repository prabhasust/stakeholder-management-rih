// F-014 T015 (TS-39; NFR-001; R-08; A-06): the organisation cards of one list page read the people of ALL their
// organisations (and visible units) in one batched read, not one read per card. Last contact keeps its meaning: the
// latest confirmed link date over the organisation's people and its visible units' people.
//
// The reader is a small fake that counts calls; no store is involved.
import { describe, expect, it } from "vitest";
import type { StoredRecord } from "../../connectors/record-store/port";
import { cardsOf, newOrganisationCache } from "../../services/bff/src/register/stakeholder-cards";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

const ok = <T>(value: T) => Promise.resolve({ ok: true as const, value });
const row = (id: string, fields: Record<string, unknown> = {}): StoredRecord => ({ id, version: "1", ...fields });

/** Five organisations; org-1 has one visible unit, whose person counts towards org-1's last contact. */
const ORGANISATIONS = ["org-1", "org-2", "org-3", "org-4", "org-5"].map((id) => row(id, { name: id }));
const PEOPLE: StoredRecord[] = [
  row("p-1", { organisation: "org-1" }), row("p-2", { organisation: "org-2" }), row("p-unit", { organisation: "unit-1" }),
];
const LINKS: StoredRecord[] = [
  row("l-1", { person: "p-1", artefact: "i-1", linkDate: "2026-03-01" }),
  row("l-2", { person: "p-2", artefact: "i-2", linkDate: "2026-04-01" }),
  row("l-3", { person: "p-unit", artefact: "i-3", linkDate: "2026-05-01" }),
];
const INTERACTIONS: StoredRecord[] = ["i-1", "i-2", "i-3"].map((id) => row(id, { status: "confirmed" }));

function countingReader() {
  const personReads: string[][] = [];
  const reader = {
    // F-025: cards read the caller to decide the relationship status; this caller has no profile, so no assessment is read.
    user: async () => ({
      hubUserId: "00000000-0000-4000-8000-00000000a601", roles: ["relationship_owner"], scopes: ["network"], clearance: { network: "restricted" },
      holdsColumnProfile: false, hubWideClearance: "restricted", hiddenFields: ["assessment.statusRating"],
    }),
    request: {},
    // CR-F025-08: contactOf reads the interactions the people are linked to first, in one read of people.
    listAll(table: string, query: { linkedPersonIn?: string[] }) {
      const linked = new Set(LINKS.filter((link) => query.linkedPersonIn?.includes(String(link.person))).map((link) => link.artefact));
      return ok({ rows: table === "interaction" ? INTERACTIONS.filter((interaction) => linked.has(interaction.id)) : [], complete: true });
    },
    listUnder: (id: string) => ok({ rows: id === "org-1" ? [row("unit-1")] : [], complete: true }),
    listIn(table: string, field: string, values: readonly string[]) {
      if (table === "person") {
        personReads.push([...values]);
        return ok(PEOPLE.filter((person) => values.includes(String(person.organisation))));
      }
      if (table === "link") return ok(LINKS.filter((link) => values.includes(String(link.person))));
      if (table === "interaction") return ok(INTERACTIONS.filter((interaction) => values.includes(interaction.id)));
      return ok([] as StoredRecord[]);
    },
  };
  return { reader: reader as unknown as RegisterReader, personReads };
}

describe("organisation cards of one page", () => {
  it("fr_007 give a caller without the profile a null relationship status that names the masked field", async () => {
    const { reader } = countingReader();
    const page = ORGANISATIONS.map((organisation) => ({ table: "organisation" as const, row: organisation }));
    const cards = await cardsOf(reader, page, newOrganisationCache(), new Date("2026-06-01"));
    if (!cards.ok) throw new Error("cards failed");
    expect(cards.value.every((card) => card.relationshipStatus === null && card.maskedFields.join() === "relationshipStatus")).toBe(true);
  });

  it("read the people of every organisation and unit in one batched read", async () => {
    const { reader, personReads } = countingReader();
    const page = ORGANISATIONS.map((organisation) => ({ table: "organisation" as const, row: organisation }));
    const cards = await cardsOf(reader, page, newOrganisationCache(), new Date("2026-06-01"));
    expect(cards.ok).toBe(true);
    // One read for five organisations: the failing behaviour was one read each.
    expect(personReads).toHaveLength(1);
    expect(new Set(personReads[0])).toEqual(new Set(["org-1", "org-2", "org-3", "org-4", "org-5", "unit-1"]));
  });

  it("keep last contact over the organisation's people and its visible units' people", async () => {
    const { reader } = countingReader();
    const page = ORGANISATIONS.map((organisation) => ({ table: "organisation" as const, row: organisation }));
    const cards = await cardsOf(reader, page, newOrganisationCache(), new Date("2026-06-01"));
    if (!cards.ok) throw new Error("cards failed");
    const lastContactOf = (id: string) => (cards.value.find((card) => card.id === id) as { lastContact: string | null }).lastContact;
    expect(lastContactOf("org-1")).toBe("2026-05-01"); // the unit's person is later than org-1's own person
    expect(lastContactOf("org-2")).toBe("2026-04-01");
    expect(lastContactOf("org-3")).toBeNull();
  });
});
