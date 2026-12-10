// F-025 T048 (TS-20 backend part; FR-018, FS-REG-01, Story 2 sc. 6): listStakeholders carries each card's relationship
// status and takes a `relationshipStatus` filter (CR-F025-03 part A).
// - A holder's card status equals the key; a non-holder's is null with the opinion fields named as masked.
// - The filter lists exactly the key's ids for a holder, and is 400 naming `relationshipStatus` for a non-holder.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allCards, sweepProfilePath, type Card } from "../support/register-doors";
import { entriesOf, expectedOf, holders, nonHolders, relationshipKey } from "../support/relationship-key";

type StatusCard = Card & { relationshipStatus: string | null; maskedFields: string[] };

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const plannedCases = new Set(loadRelationshipPlan().cases.map((planned) => planned.caseId));
const caseStakeholder = (caseId: string) => loadRelationshipPlan().cases.find((planned) => planned.caseId === caseId)!.stakeholder;

describe("TS-20 the stakeholder list's relationship status (FR-018)", () => {
  it("fr_018 each card's status equals the key for a holder, and is masked for a non-holder", async () => {
    let compared = 0;
    const cardsByUser = new Map<string, StatusCard[]>();
    for (const entry of relationshipKey().entries.filter((candidate) => plannedCases.has(candidate.caseId))) {
      const expected = expectedOf(entry);
      if (expected.surfacesEmpty.includes("relationship-assessments")) continue;
      if (!cardsByUser.has(entry.seededUser)) cardsByUser.set(entry.seededUser, (await allCards(system, await system.tokenFor(entry.seededUser))) as StatusCard[]);
      const card = cardsByUser.get(entry.seededUser)!.find((candidate) => candidate.id === caseStakeholder(entry.caseId));
      if (card === undefined) continue; // an archived stakeholder is not on the default list
      expect(card.relationshipStatus, `${entry.caseId} ${entry.seededUser}`).toBe(expected.relationshipStatus);
      if (!expected.assessmentAccess) expect(card.maskedFields.length, `${entry.caseId} masked`).toBeGreaterThan(0);
      compared += 1;
    }
    expect(compared).toBeGreaterThan(0);
  }, 300_000);

  it("fr_018 the status filter lists exactly the key's ids for a holder", async () => {
    let compared = 0;
    for (const entry of entriesOf("ASM-VOLUME-STATUS").filter((candidate) => holders().includes(candidate.seededUser))) {
      for (const order of expectedOf(entry).priorityOrder ?? []) {
        const cards = await allCards(system, await system.tokenFor(entry.seededUser), { ...({ relationshipStatus: order.filter.relationshipStatus } as object) });
        expect(cards.map((card) => card.id).sort(), entry.seededUser).toEqual([...order.stakeholderIds].sort());
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 300_000);

  it("fr_018 the status filter is 400 naming relationshipStatus for a non-holder and for a value off the scale", async () => {
    for (const user of nonHolders()) {
      const reply = await callBackend(system, await system.tokenFor(user), "GET", "/api/v1/register/stakeholders?relationshipStatus=cooling");
      expect(reply.status, user).toBe(400);
      expect(reply.body.field, user).toBe("relationshipStatus");
    }
    const holder = await system.tokenFor(holders()[0]);
    const offScale = await callBackend(system, holder, "GET", "/api/v1/register/stakeholders?relationshipStatus=excellent");
    expect(offScale.status).toBe(400);
  });
});
