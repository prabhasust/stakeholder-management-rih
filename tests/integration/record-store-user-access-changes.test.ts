// T026 (T-GEN-02; FR-019; tasks feedback 5 item 2): the records mock's test hook changeUserAccess takes a clearance
// either as one level, applied to every scope the user holds, or per scope, changing only the scopes it names. A
// change made through an alias applies when the same user calls by hub user id, and resetRun undoes it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { loadRecordsSeed } from "../support/records-fixtures";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

const interactions = () => loadRecordsSeed().records.filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions");
const interactionOf = (scope: string, sensitivity: string) => interactions().find((record) => record.scope === scope && record.sensitivity === sensitivity)!;
const pathOf = (scope: string, sensitivity: string) => `${API}/srih_interactions(${String(interactionOf(scope, sensitivity).mockSeedForm.srih_interactionid)})?$select=srih_interactionid`;

describe("T-GEN-02 changeUserAccess, both clearance forms", () => {
  let running: RunningRecordsMock;
  // SEED-USER-004 holds both team scopes, cleared to restricted in both.
  const alias = "SEED-USER-004";
  beforeAll(async () => { running = await startRecordsMock(); });
  afterAll(async () => { await running.close(); });

  const status = async (userId: string, scope: string, sensitivity: string) => (await running.call(userId, "GET", pathOf(scope, sensitivity))).status;

  it("starts cleared to restricted in both scopes", async () => {
    expect(await status(alias, "network", "restricted")).toBe(200);
    expect(await status(alias, "retail-facing", "restricted")).toBe(200);
  });

  it("applies the single-level form to every scope the user holds", async () => {
    running.mock.changeUserAccess(running.run.runId, alias, { clearance: "general" });
    expect(await status(alias, "network", "restricted")).toBe(404);
    expect(await status(alias, "retail-facing", "restricted")).toBe(404);
    expect(await status(alias, "network", "general")).toBe(200);
    expect(await status(alias, "retail-facing", "general")).toBe(200);
    running.mock.resetRun(running.run.runId);
    expect(await status(alias, "network", "restricted")).toBe(200);
    expect(await status(alias, "retail-facing", "restricted")).toBe(200);
  });

  it("changes only the scopes the per-scope form names", async () => {
    running.mock.changeUserAccess(running.run.runId, alias, { clearance: { network: "general" } });
    expect(await status(alias, "network", "restricted")).toBe(404);
    expect(await status(alias, "retail-facing", "restricted")).toBe(200);
    running.mock.resetRun(running.run.runId);
  });

  it("applies a change made through the alias when the same user calls by hub user id", async () => {
    const hubUserId = resolveSeededUserId(alias) as string;
    running.mock.changeUserAccess(running.run.runId, alias, { clearance: { network: "general" } });
    expect(await status(hubUserId, "network", "restricted")).toBe(404);
    expect(await status(hubUserId, "retail-facing", "restricted")).toBe(200);
    running.mock.resetRun(running.run.runId);
    expect(await status(hubUserId, "network", "restricted")).toBe(200);
  });
});
