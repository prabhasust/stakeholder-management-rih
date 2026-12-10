// F-014 T015 (TS-06, TS-07 module part; FR-003, FR-004, A-06, DEC-F014-07, NFR-001): the linked lists and "last
// contact" of a person or organisation page, worked out from the rows the user may open. For each register answer-key
// record and its seeded user, the module gives the key's last contact and linked lists: links on draft interactions and
// links or interactions the user may not open are not counted. The organisation roll-up stops at 300 people (3 pages of
// 100), keeping the first 300 by record id, and says it is not complete.
//
// The rows are the records seed's, kept to what the user may open under F-006's rule (as the key generator does).
import { describe, expect, it } from "vitest";
import { hubRowId } from "../../data/synthetic/hub-records";
import {
  lastContactOf, linkedListsOf, rollUpPeople, ROLL_UP_PEOPLE_LIMIT, type ArtefactRow, type ArtefactRows, type InteractionRow, type LinkRow,
} from "../../services/bff/src/register/linked-records";
import {
  isArchived, keyEntries, organisationOfPerson, parentOf, seedTable, userMayOpen, type KeyEntry, type SeedRow,
} from "../support/register-doors";

const asLink = (seed: SeedRow): LinkRow => ({
  id: seed.id, person: String(seed.row._srih_person_value), artefact: String(seed.row._srih_artefact_value),
  role: (seed.row._srih_role_value as string | undefined) ?? null, linkDate: (seed.row.srih_linkdate as string | undefined) ?? null,
});
const asInteraction = (seed: SeedRow): InteractionRow => ({ id: seed.id, status: (seed.row.srih_status as string | undefined) ?? null });

/** The visible organisations below one, through visible children only (as the key generator walks them). */
function visibleUnitIds(user: string, organisationId: string): string[] {
  return seedTable("accounts").filter((row) => parentOf(row) === organisationId && userMayOpen(user, row))
    .flatMap((child) => [child.id, ...visibleUnitIds(user, child.id)]);
}

/** The people a record page covers for the user: the person, or the organisation's and its visible units' people. */
function peopleOf(entry: KeyEntry): string[] {
  const id = entry.record!.id;
  if (seedTable("contacts").some((row) => row.id === id)) return [id];
  const organisations = [id, ...visibleUnitIds(entry.seededUser, id)];
  return seedTable("contacts").filter((row) => organisations.includes(organisationOfPerson(row)) && userMayOpen(entry.seededUser, row)).map((row) => row.id);
}

/** The links and interactions the user may open, for those people. */
function visibleRowsFor(entry: KeyEntry) {
  const people = peopleOf(entry);
  const links = seedTable("srih_links").filter((row) => people.includes(String(row.row._srih_person_value)) && userMayOpen(entry.seededUser, row)).map(asLink);
  const interactions = seedTable("srih_interactions").filter((row) => userMayOpen(entry.seededUser, row)).map(asInteraction);
  return { links, interactions };
}

/**
 * The commitments, issues and risks the user may open, as the page's door reads them: removed rows left out. Only the
 * id matters to the lists' contents. No document is seeded, so that list is empty, as in the key.
 */
function openableArtefactsFor(entry: KeyEntry): ArtefactRows {
  const openable = (entitySet: string): ArtefactRow[] => seedTable(entitySet)
    .filter((row) => !isArchived(row) && userMayOpen(entry.seededUser, row)).map((row) => ({ id: row.id, title: null, date: null }));
  return { commitments: openable("srih_commitments"), issues: openable("srih_issues"), risks: openable("srih_risks"), documents: [] };
}

const recordEntries = () => keyEntries().filter((entry) => entry.record !== undefined && entry.record.found !== false);

describe("TS-06, TS-07 last contact (FR-003, FR-004)", () => {
  it("fr_003 the key holds record entries to compare, some with a last contact", () => {
    expect(recordEntries().length).toBeGreaterThan(0);
    expect(recordEntries().some((entry) => entry.record!.lastContact !== null)).toBe(true);
  });

  it("fr_003 for every key record and seeded user, last contact equals the key (draft and hidden links not counted)", () => {
    const differences = recordEntries().flatMap((entry) => {
      const { links, interactions } = visibleRowsFor(entry);
      const shown = lastContactOf(links, interactions);
      return shown === entry.record!.lastContact ? [] : [`${entry.caseId} ${entry.seededUser}: ${shown} != ${entry.record!.lastContact}`];
    });
    expect(differences).toEqual([]);
  });

  it("fr_003 a link on a draft interaction never counts as contact", () => {
    const drafts = seedTable("srih_interactions").filter((row) => row.row.srih_status === "draft");
    expect(drafts.length).toBeGreaterThan(0);
    const draftLinks = seedTable("srih_links").filter((row) => drafts.some((draft) => draft.id === row.row._srih_artefact_value)).map(asLink);
    expect(draftLinks.length).toBeGreaterThan(0);
    expect(lastContactOf(draftLinks, drafts.map(asInteraction))).toBeNull();
  });

  it("fr_002 a link whose interaction the user may not open never counts as contact", () => {
    const confirmed = seedTable("srih_interactions").filter((row) => row.row.srih_status === "confirmed");
    const links = seedTable("srih_links").filter((row) => confirmed.some((interaction) => interaction.id === row.row._srih_artefact_value)).map(asLink);
    expect(links.length).toBeGreaterThan(0);
    // The interactions passed are the ones the user may open: here, none.
    expect(lastContactOf(links, [])).toBeNull();
  });
});

describe("TS-06, TS-07 linked lists (FR-003, FR-004)", () => {
  it("fr_003 for every key record and seeded user, commitments, issues, risks and documents equal the key", () => {
    // Some list in the key is not empty, so an empty answer cannot pass.
    expect(recordEntries().some((entry) => entry.record!.commitments.length > 0)).toBe(true);
    const differences = recordEntries().flatMap((entry) => {
      const { links } = visibleRowsFor(entry);
      const lists = linkedListsOf(links, openableArtefactsFor(entry));
      // The module lists latest first and the key by id, so the ids are compared sorted (as the page tests do).
      const idsOf = (rows: ReadonlyArray<{ id: string }>) => rows.map((row) => row.id).sort();
      const shown = { commitments: idsOf(lists.commitments), issues: idsOf(lists.issues), risks: idsOf(lists.risks), documents: idsOf(lists.documents) };
      const expected = { commitments: entry.record!.commitments, issues: entry.record!.issues, risks: entry.record!.risks, documents: entry.record!.documents };
      return JSON.stringify(shown) === JSON.stringify(expected) ? [] : [`${entry.caseId} ${entry.seededUser}`];
    });
    expect(differences).toEqual([]);
  });
});

describe("TS-07, TS-39 the organisation roll-up cap (NFR-001)", () => {
  it("nfr_001 up to 300 people the roll-up is complete and keeps every person", () => {
    const ids = Array.from({ length: ROLL_UP_PEOPLE_LIMIT }, (_, index) => hubRowId("person", 9000 + index));
    expect(rollUpPeople(ids)).toEqual({ ids: [...ids].sort(), complete: true });
  });

  it("nfr_001 above 300 people the roll-up keeps the first 300 by record id and is not complete", () => {
    expect(ROLL_UP_PEOPLE_LIMIT).toBe(300);
    const ids = Array.from({ length: ROLL_UP_PEOPLE_LIMIT + 1 }, (_, index) => hubRowId("person", 9400 - index));
    const rolled = rollUpPeople(ids);
    expect(rolled.complete).toBe(false);
    expect(rolled.ids).toEqual([...ids].sort().slice(0, ROLL_UP_PEOPLE_LIMIT));
  });

  it("nfr_001 every Local pack organisation is well under the cap (rollUpComplete true, TS-07)", () => {
    const people = seedTable("contacts").filter((row) => !isArchived(row));
    for (const organisation of seedTable("accounts")) {
      const count = people.filter((person) => organisationOfPerson(person) === organisation.id).length;
      expect(count, organisation.id).toBeLessThanOrEqual(ROLL_UP_PEOPLE_LIMIT);
    }
  });
});
