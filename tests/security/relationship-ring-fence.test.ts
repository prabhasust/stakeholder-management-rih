// F-025 T029 (TS-04; FR-019, SC-006, NFR-RF-01, BI-17, FS-ACC-03, FS-ACC-04, IT-30): a sweep over every F-025 read door and the
// stakeholder list, for each key user.
// - The F-005 assessment canary (ASM-CANARY) never reaches a user the key says may not see it, on any door.
// - A user's direct link to a stakeholder they may not open gets a 404 body like a random id's.
// - ASM-RESTRICTED is on no list, map, heat map or needs-attention reply of a user who is not cleared.
// - The surfaces are in RELATIONSHIP_SURFACES.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { RELATIONSHIP_BASE } from "../support/relationship-doors";
import { entriesOf, expectedOf, relationshipKey, stakeholderOf, startRelationshipSystem } from "../support/relationship-key";
import { RELATIONSHIP_SURFACES } from "./ring-fencing-surfaces";

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const READ_PATHS = ["/priority?pageSize=100", "/priority/map", "/heat-map", "/needs-attention?pageSize=100", "/settings"];
const withoutRequestId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined, instance: undefined });

/** The reply texts of one relationship door, followed to its last page. */
async function sweepPaged(token: string, path: string): Promise<string[]> {
  const texts: string[] = [];
  let cursor: string | undefined;
  do {
    const joiner = path.includes("?") ? "&" : "?";
    const reply = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}${path}${cursor === undefined ? "" : `${joiner}cursor=${encodeURIComponent(cursor)}`}`);
    texts.push(reply.text);
    cursor = reply.body?.nextCursor;
  } while (cursor !== undefined);
  return texts;
}

/** Every reply text a user gets from the relationship read doors and the stakeholder list, followed to its last page. */
async function sweepOf(userId: string, assessmentsPath: string): Promise<string[]> {
  const token = await system.tokenFor(userId);
  const texts: string[] = [];
  for (const path of [...READ_PATHS, assessmentsPath]) texts.push(...(await sweepPaged(token, path)));
  let cursor: string | undefined;
  do {
    const reply = await callBackend(system, token, "GET", `/api/v1/register/stakeholders?pageSize=100${cursor === undefined ? "" : `&cursor=${encodeURIComponent(cursor)}`}`);
    texts.push(reply.text);
    cursor = reply.body?.nextCursor;
  } while (cursor !== undefined);
  return texts;
}

describe("TS-04 the ring fence on every relationship door (FR-019)", () => {
  it("fr_019 the F-005 assessment canary never reaches a user the key says may not see it", async () => {
    const { kind, id } = stakeholderOf("ASM-CANARY");
    const canaryId = expectedOf(entriesOf("ASM-CANARY").find((entry) => expectedOf(entry).canaryVisible)!).historyIds[0];
    const phrase = String(system.records.readRow("srih_assessments", canaryId)?.srih_comment ?? "");
    expect(phrase.length).toBeGreaterThan(0);
    let swept = 0;
    for (const entry of entriesOf("ASM-CANARY")) {
      const texts = (await sweepOf(entry.seededUser, `/${kind}/${id}/assessments`)).join("\n");
      if (expectedOf(entry).canaryVisible) expect(texts, `${entry.seededUser} sees it`).toContain(canaryId);
      else {
        expect(texts, `${entry.seededUser} id`).not.toContain(canaryId);
        expect(texts, `${entry.seededUser} phrase`).not.toContain(phrase);
      }
      swept += 1;
    }
    expect(swept).toBeGreaterThan(0);
  }, 300_000);

  it("fr_019 a direct link to a stakeholder the user may not open gets the 404 a random id gets", async () => {
    const plannedCases = new Set(loadRelationshipPlan().cases.map((planned) => planned.caseId));
    let compared = 0;
    for (const entry of relationshipKey().entries.filter((candidate) => plannedCases.has(candidate.caseId) && expectedOf(candidate).surfacesEmpty.includes("relationship-assessments"))) {
      const { kind, id } = stakeholderOf(entry.caseId);
      const token = await system.tokenFor(entry.seededUser);
      const hidden = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}/${kind}/${id}/assessments`);
      const random = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}/${kind}/${randomUUID()}/assessments`);
      expect([hidden.status, random.status], `${entry.caseId} ${entry.seededUser}`).toEqual([404, 404]);
      expect(withoutRequestId(hidden.body), `${entry.caseId} ${entry.seededUser}`).toEqual(withoutRequestId(random.body));
      compared += 1;
    }
    expect(compared).toBeGreaterThan(0);
  }, 300_000);

  it("fr_019 ASM-RESTRICTED is on no surface the key says is empty of it for that user", async () => {
    const { kind, id } = stakeholderOf("ASM-RESTRICTED");
    const pathOf: Record<string, string> = {
      "relationship-assessments": `/${kind}/${id}/assessments`, "relationship-priority": "/priority?pageSize=100", "relationship-map": "/priority/map",
      "relationship-heat-map": "/heat-map", "relationship-needs-attention": "/needs-attention?pageSize=100",
    };
    let checked = 0;
    for (const entry of entriesOf("ASM-RESTRICTED")) {
      const token = await system.tokenFor(entry.seededUser);
      for (const surface of expectedOf(entry).surfacesEmpty.filter((candidate) => pathOf[candidate] !== undefined)) {
        const texts = (await sweepPaged(token, pathOf[surface])).join("\n");
        expect(texts, `${entry.seededUser} ${surface}`).not.toContain(id);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  }, 300_000);

  it("fr_023 the seven read doors and the record door are in RELATIONSHIP_SURFACES, built by F-025", () => {
    const ids = RELATIONSHIP_SURFACES.map((surface) => surface.id);
    expect(ids).toEqual(expect.arrayContaining([
      "relationship-assessments", "relationship-record", "relationship-priority", "relationship-map", "relationship-heat-map", "relationship-heat-cell", "relationship-needs-attention", "relationship-settings",
    ]));
    expect(RELATIONSHIP_SURFACES.every((surface) => surface.builtBy === "F-025")).toBe(true);
  });
});
