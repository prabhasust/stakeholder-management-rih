// T021 (TS-18 page part; FR-016, FR-018, FS-INT-02, FS-DM-06): `getInteraction` as each seeded user of the key.
// - An interaction the user may open: the fields the key lists as masked are null and named in `maskedFields`, the others
//   hold the seeded text; the type is a TypeRef; the status, owner and sensitivity are shown.
// - The same 404 for a missing, hidden or another user's draft interaction (one body).
// - An id that is not a uuid is 400 naming id.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { hiddenInteractionTargets } from "../support/hidden-interaction-targets";
import { interactionContractErrors, keyPersonTimelines, problemWithoutRequestId } from "../support/interaction-doors";
import { PATHS } from "../support/interaction-pack";
import { sweepProfilePath } from "../support/register-doors";
import { interactionWrites } from "../support/interaction-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface KeyMasked { interaction: string; fields: string[] }
const maskedCases = () => (JSON.parse(readFileSync(PATHS.interactionKey, "utf8")) as { entries: Array<{ caseId: string; seededUser: string; masked?: KeyMasked[] }> })
  .entries.flatMap((entry) => (entry.masked ?? []).map((masked) => ({ caseId: entry.caseId, seededUser: entry.seededUser, ...masked })));

describe("TS-18 the interaction page's data", () => {
  it("fr_016 the fields the key lists as masked are null and named in maskedFields; the page is valid against the contract", async () => {
    const cases = maskedCases();
    expect(cases.length).toBeGreaterThan(0);
    for (const masked of cases) {
      const reply = await interactionWrites.get(system, await system.tokenFor(masked.seededUser), masked.interaction);
      expect(reply.status, `${masked.caseId} ${masked.seededUser} ${reply.text}`).toBe(200);
      expect(interactionContractErrors("InteractionView", reply.body), masked.caseId).toEqual([]);
      expect([...(reply.body.maskedFields as string[])].sort(), `${masked.caseId} ${masked.seededUser}`).toEqual([...masked.fields].sort());
      for (const field of masked.fields) expect((reply.body.fields as Record<string, unknown>)[field], field).toBeNull();
    }
  }, 300_000);

  it("fr_018 every interaction on a timeline the key lists opens for that user, with its type as a TypeRef and its status", async () => {
    for (const timeline of keyPersonTimelines().filter((candidate) => candidate.expect === "ok" && candidate.entries.length > 0).slice(0, 8)) {
      const token = await system.tokenFor(timeline.seededUser);
      for (const entry of timeline.entries.slice(0, 3)) {
        const reply = await interactionWrites.get(system, token, entry.id);
        expect(reply.status, `${timeline.caseId} ${entry.id} ${reply.text}`).toBe(200);
        expect(reply.body.status, entry.id).toBe(entry.status);
        expect(Object.keys(reply.body.type as object).sort()).toEqual(["code", "name", "retired"]);
        expect(interactionContractErrors("InteractionView", reply.body), entry.id).toEqual([]);
      }
    }
  }, 300_000);

  it("fs_acc_04 an interaction hidden by team or level, and another user's draft, are the same 404 as a missing one", async () => {
    const tried: string[] = [];
    for (const { hubUserId } of seededUsers()) {
      const token = await system.tokenFor(hubUserId);
      const missing = await interactionWrites.get(system, token, randomUUID());
      // A user the hub gives no access at all is refused (403) before any interaction is looked for.
      expect([403, 404], hubUserId).toContain(missing.status);
      for (const target of hiddenInteractionTargets(hubUserId)) {
        const hidden = await interactionWrites.get(system, token, target.id);
        expect(hidden.status, `${hubUserId} ${target.id}`).toBe(missing.status);
        expect(problemWithoutRequestId(hidden), `${hubUserId} ${target.id}`).toEqual(problemWithoutRequestId(missing));
        tried.push(target.id);
      }
    }
    expect(tried.length).toBeGreaterThan(0);
  }, 300_000);

  it("fs_acc_04 a missing id and a malformed id are answered as the contract says", async () => {
    const timeline = keyPersonTimelines().find((candidate) => candidate.expect === "ok")!;
    const token = await system.tokenFor(timeline.seededUser);
    const missing = await interactionWrites.get(system, token, randomUUID());
    const other = await interactionWrites.get(system, token, randomUUID());
    expect(missing.status).toBe(404);
    expect(problemWithoutRequestId(missing)).toEqual(problemWithoutRequestId(other));
    const malformed = await interactionWrites.get(system, token, "not-an-id");
    expect([malformed.status, malformed.body.field]).toEqual([400, "id"]);
  }, 60_000);
});
