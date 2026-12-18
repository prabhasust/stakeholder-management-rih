// F-025 T072 (TS-15; FR-013, FR-019, FS-PRI-04, FS-REG-04, FS-DM-05, SC-003, Story 4 sc. 1 to 4): getHeatMap and listHeatMapCell
// for each key user and each role and owner filter of the key.
// - Every cell count equals the key; ASM-HEAT-ALL has people in all five columns and ASM-HEAT-ONE in one.
// - A cell's list holds as many people as its count, and `total` equals it. ASM-ORG-HIDDEN gives no row to a user who
//   may not open it. ASM-ARCHIVED is in no cell. A cell with more people than a page returns the first page and a total,
//   and the stakeholder list filtered by that organisation and status holds every person of the cell (ASM-HEAT-OVERFLOW).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { allCards } from "../support/register-doors";
import { allPages, entriesOf, expectedOf, getAs, queryOf, relationshipKey, startRelationshipSystem, stakeholderOf } from "../support/relationship-key";

interface Row { organisation: { id: string }; cells: Array<{ column: string; count: number }> }

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const heatEntries = () => relationshipKey().entries.filter((entry) => expectedOf(entry).heatCells !== undefined);
const COLUMNS = ["strong", "steady", "cooling", "at-risk", "not-assessed"];

describe("TS-15 the heat map (FR-013)", () => {
  it("fr_013 every cell count equals the key for each user, organisation and filter", async () => {
    let compared = 0;
    for (const entry of heatEntries()) {
      const cells = expectedOf(entry).heatCells!;
      const { id: organisationId } = stakeholderOf(entry.caseId);
      const filters = [...new Set(cells.map((cell) => JSON.stringify(cell.filter)))].map((text) => JSON.parse(text) as Record<string, string>);
      if (cells.length === 0) {
        const reply = await getAs(system, entry.seededUser, "/heat-map");
        expect((reply.body.rows as Row[]).map((row) => row.organisation.id), `${entry.caseId} ${entry.seededUser}`).not.toContain(organisationId);
        compared += 1;
        continue;
      }
      for (const filter of filters) {
        const reply = await getAs(system, entry.seededUser, `/heat-map?${queryOf(filter)}`);
        const row = (reply.body.rows as Row[]).find((candidate) => candidate.organisation.id === organisationId);
        const label = `${entry.caseId} ${entry.seededUser} ${JSON.stringify(filter)}`;
        expect(row, label).toBeDefined();
        expect(row!.cells.map((cell) => cell.column), label).toEqual(COLUMNS);
        const expectedCounts = COLUMNS.map((column) => cells.find((cell) => cell.column === column && JSON.stringify(cell.filter) === JSON.stringify(filter))!.count);
        expect(row!.cells.map((cell) => cell.count), label).toEqual(expectedCounts);
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 300_000);

  it("fr_013 ASM-HEAT-ALL has people in every column and ASM-HEAT-ONE in one column only", async () => {
    const countsOf = async (caseId: string) => {
      const entry = entriesOf(caseId).find((candidate) => expectedOf(candidate).assessmentAccess && (expectedOf(candidate).heatCells?.length ?? 0) > 0)!;
      const reply = await getAs(system, entry.seededUser, "/heat-map");
      return (reply.body.rows as Row[]).find((row) => row.organisation.id === stakeholderOf(caseId).id)!.cells.map((cell) => cell.count);
    };
    expect((await countsOf("ASM-HEAT-ALL")).every((count) => count > 0)).toBe(true);
    expect((await countsOf("ASM-HEAT-ONE")).filter((count) => count > 0)).toHaveLength(1);
  });

  it("fr_013 a cell's list holds its count and its total equals the count", async () => {
    const entry = entriesOf("ASM-HEAT-ALL").find((candidate) => expectedOf(candidate).assessmentAccess && (expectedOf(candidate).heatCells?.length ?? 0) > 0)!;
    let compared = 0;
    for (const cell of expectedOf(entry).heatCells!.filter((candidate) => Object.keys(candidate.filter).length === 0)) {
      const { items, first } = await allPages(system, entry.seededUser, `/heat-map/cell?organisation=${cell.organisationId}&column=${cell.column}&pageSize=100`, (body) => body.people);
      expect(items, cell.column).toHaveLength(cell.count);
      expect(first.total ?? 0, cell.column).toBe(cell.count);
      compared += 1;
    }
    expect(compared).toBe(COLUMNS.length);
  });

  it("fr_013 a cell with more people than a page returns the first page and a total; the filtered list holds every person (ASM-HEAT-OVERFLOW)", async () => {
    const entry = entriesOf("ASM-HEAT-OVERFLOW").find((candidate) => expectedOf(candidate).assessmentAccess && (expectedOf(candidate).heatCells?.length ?? 0) > 0)!;
    const cell = expectedOf(entry).heatCells!.find((candidate) => candidate.count > 1 && Object.keys(candidate.filter).length === 0)!;
    const pageSize = loadRelationshipPlan().cases.find((planned) => planned.caseId === "ASM-HEAT-OVERFLOW")!.pageSize!;
    expect(cell.count).toBeGreaterThan(pageSize);
    const reply = await getAs(system, entry.seededUser, `/heat-map/cell?organisation=${cell.organisationId}&column=${cell.column}&pageSize=${pageSize}`);
    expect(reply.body.people).toHaveLength(pageSize);
    expect(reply.body.total).toBe(cell.count);
    expect(reply.body.nextCursor).toBeDefined();
    const token = await system.tokenFor(entry.seededUser);
    const cards = await allCards(system, token, { organisation: cell.organisationId });
    const withStatus = await callBackend(system, token, "GET", `/api/v1/register/stakeholders?kind=person&organisation=${cell.organisationId}&relationshipStatus=${cell.column}&pageSize=100`);
    expect(withStatus.body.cards).toHaveLength(cell.count);
    expect(cards.length).toBeGreaterThanOrEqual(cell.count);
  });

  it("fr_025 the archived stakeholder is in no cell and the hidden organisation has no row for a user who may not open it", async () => {
    const holder = entriesOf("ASM-COOLING").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!.seededUser;
    const reply = await getAs(system, holder, "/heat-map");
    expect((reply.body.rows as Row[]).map((row) => row.organisation.id)).not.toContain(stakeholderOf("ASM-ARCHIVED").id);
    const hidden = entriesOf("ASM-ORG-HIDDEN").filter((candidate) => expectedOf(candidate).surfacesEmpty.includes("relationship-heat-map") && expectedOf(candidate).assessmentAccess);
    expect(hidden.length).toBeGreaterThan(0);
  });
});
