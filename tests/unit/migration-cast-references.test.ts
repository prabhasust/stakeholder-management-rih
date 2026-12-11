// F-033 fix (FR-015, SYN-SAF-01): the notes pages and the session transcript name cast people by reference, and the
// generator writes the name the screened cast holds in this build. A supplied name list may replace a planned name; a
// literal name in the case table would then still reach the pack, so the case table must hold none.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PLANNED_PAGES, TRANSCRIPT_LINES, withNewContacts, type NewContactNameSource } from "../../data/synthetic/migration-answer-key";
import { createMigrationFiles } from "../../data/synthetic/migration-items";
import { loadScreeningResources } from "../../data/synthetic/name-screening";
import { createNotesItems } from "../../data/synthetic/notes-items";
import { loadRegisterInputs, namePartsOf, type CastPerson } from "../../data/synthetic/register-items";
import { seededUsers } from "../../data/synthetic/seeded-users";

const { cast: plannedCast, organisations } = loadRegisterInputs();

// Every cast person renamed, as a supplied list would do, so a planned name left in a text shows up.
const RENAMED_FAMILY = "Renamedperson";
const renamedCast: CastPerson[] = plannedCast.map((person, index) => ({ ...person, inventedName: `Given${String.fromCharCode(65 + (index % 26))}${index} ${RENAMED_FAMILY}` }));

// The migration files also hold new contacts, named by the cast's screening; an empty list keeps their planned names.
const nameSource: NewContactNameSource = {
  fixedSeed: "2026-12-01", pools: JSON.parse(readFileSync("data/synthetic/persons/name-lists.json", "utf8")), list: [], resources: loadScreeningResources(),
};

const plannedNames = plannedCast.flatMap((person) => [person.inventedName, namePartsOf(person.inventedName).given]);
const caseTableTexts = [...PLANNED_PAGES.map((page) => ({ where: page.itemId, text: page.text })), ...TRANSCRIPT_LINES.map((line, index) => ({ where: `transcript line ${index + 1}`, text: line }))];

describe("FR-015 the migration case table names cast people by reference only (SYN-SAF-01)", () => {
  it("syn_saf_01 no planned page or transcript line holds a cast display name or given name", () => {
    const hits = caseTableTexts.flatMap(({ where, text }) => plannedNames.filter((name) => new RegExp(`\\b${name}\\b`).test(text)).map((name) => `${where}: ${name}`));
    expect(hits).toEqual([]);
  });

  it("fr_015 a notes page holds the names of the cast it was built with", () => {
    const page = createNotesItems(seededUsers(), renamedCast).find((item) => item.itemId === "NOTE-001");
    const text = String((page?.mockSeedForm as { text?: string } | undefined)?.text);
    expect(text).toContain(renamedCast.find((person) => person.personId === "GOV-001")?.inventedName);
    for (const name of plannedNames) expect(text).not.toMatch(new RegExp(`\\b${name}\\b`));
  });

  it("fr_015 the transcript and the history file hold the names of the cast they were built with", () => {
    const files = createMigrationFiles(withNewContacts(renamedCast, nameSource), organisations);
    const transcript = files.find((file) => file.name === "session-transcript.txt")?.text ?? "";
    const history = files.find((file) => file.name === "aria-history.csv")?.text ?? "";
    expect(transcript).toContain(renamedCast.find((person) => person.personId === "GOV-032")?.inventedName);
    for (const name of plannedNames) expect(transcript).not.toMatch(new RegExp(`\\b${name}\\b`));
    // The staff email of a history row is made from a name too: given.family, in lower case.
    for (const person of plannedCast) expect(history).not.toContain(person.inventedName.toLowerCase().replace(/\s+/g, "."));
  });
});
