// F-025 T040 (TS-08; FR-004, BRU-10, SC-001, Story 1 sc. 4): assessments are kept as written.
// - refuseAssessmentChange and refuseAssessmentDelete give 403 to every user who can open the stakeholder, and 404 to one who
//   cannot (the stakeholder is found first), and both reasons give the same reply body.
// - F-013's generic record doors serve no assessment table.
// - Every assessment row, its version included, is the same after the run.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { RELATIONSHIP_BASE } from "../support/relationship-doors";
import { administratorOfKey, allAssessmentRows, entriesOf, expectedOf, stakeholderOf } from "../support/relationship-key";
import { randomUUID } from "node:crypto";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const withoutRequestId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined, instance: undefined });

describe("TS-08 assessments are kept (FR-004)", () => {
  it("fr_004 every persona is refused a change or a delete: 403 once the stakeholder is found, 404 when it is hidden", async () => {
    const before = allAssessmentRows(system);
    const { kind, id } = stakeholderOf("ASM-COOLING");
    const assessmentId = expectedOf(entriesOf("ASM-COOLING")[0]).latestAssessmentId!;
    const path = `${RELATIONSHIP_BASE}/${kind}/${id}/assessments/${assessmentId}`;
    const kept: unknown[] = [];
    let compared = 0;
    for (const entry of entriesOf("ASM-COOLING")) {
      const token = await system.tokenFor(entry.seededUser);
      const mayOpen = !expectedOf(entry).surfacesEmpty.includes("relationship-assessments");
      for (const method of ["PATCH", "DELETE"]) {
        const reply = await callBackend(system, token, method, path, { headers: { "idempotency-key": randomUUID() } });
        expect(reply.status, `${method} ${entry.seededUser}: ${reply.text}`).toBe(mayOpen ? 403 : 404);
        if (mayOpen) kept.push(withoutRequestId(reply.body));
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
    expect(kept.length).toBeGreaterThan(0);
    for (const body of kept) expect(body).toEqual(kept[0]);
    const administrator = await callBackend(system, await system.tokenFor(administratorOfKey()), "DELETE", path, { headers: { "idempotency-key": randomUUID() } });
    expect([403, 404]).toContain(administrator.status);
    expect(allAssessmentRows(system)).toEqual(before);
  });

  it("fr_004 the generic record doors serve no assessment table", async () => {
    const token = await system.tokenFor(entriesOf("ASM-COOLING")[0].seededUser);
    const before = allAssessmentRows(system);
    for (const table of ["assessment", "assessments", "srih_assessments"]) {
      for (const [method, path] of [["GET", `/api/v1/records/${table}?fields=comment`], ["PATCH", `/api/v1/records/${table}/${randomUUID()}`], ["DELETE", `/api/v1/records/${table}/${randomUUID()}`]]) {
        const reply = await callBackend(system, token, method, path);
        expect(reply.status, `${method} ${path}`).toBeGreaterThanOrEqual(400);
      }
    }
    expect(allAssessmentRows(system)).toEqual(before);
  });
});
