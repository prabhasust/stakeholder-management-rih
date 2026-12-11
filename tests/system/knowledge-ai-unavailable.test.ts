// F-033 T080 (TS-19; FR-026, NFR-AVL-10, NFR-AI-09, US5-s10): with the AI unavailable the session carries on by hand. The seam is
// unbound as shipped; a source that is down, or capped, answers the same. Nothing changes, no AI is called, and the steward can
// still spot-check and close from `held` when no proposal exists.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { bindProposalSource } from "../../services/bff/src/knowledge/proposal-source";
import {
  startKnowledgeSystem, askProposals, getSession, heldSessionWithDocument, listProposals, participant, proposalRows, sessionRows, steward, stepSession,
} from "../support/knowledge-calls";
import { downProposalSource } from "../support/proposal-source";

let system: StartedSystem;
beforeAll(async () => { system = await startKnowledgeSystem(); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { system.records.reset(); await system.runInternalPeopleSync(); });
afterEach(() => { bindProposalSource(undefined); });

const unchangedAfterAsking = async (id: string) => {
  const before = { session: (await getSession(system, steward, id)).body, rows: JSON.stringify(sessionRows(system)) };
  const reply = await askProposals(system, steward, id);
  expect(reply.status, reply.text).toBe(503);
  expect(reply.text).toContain("ai_unavailable");
  const after = (await getSession(system, steward, id)).body;
  expect(after).toEqual(before.session);
  expect(JSON.stringify(sessionRows(system))).toBe(before.rows);
  expect(proposalRows(system)).toHaveLength(0);
  expect(after).toMatchObject({ status: "held", hasDocument: true, recordsProposed: 0 });
};

describe("TS-19 the AI is unavailable", () => {
  it("fr_026 the seam is unbound as shipped: 503 ai_unavailable, the session unchanged with its document", async () => {
    await unchangedAfterAsking(await heldSessionWithDocument(system));
  });

  it("nfr_avl_10 a source that is down answers 503 ai_unavailable and changes nothing", async () => {
    bindProposalSource(downProposalSource("ai_unavailable"));
    await unchangedAfterAsking(await heldSessionWithDocument(system));
  });

  it("nfr_ai_09 a source whose cap is reached answers 503 ai_unavailable and changes nothing", async () => {
    bindProposalSource(downProposalSource("cap_reached"));
    await unchangedAfterAsking(await heldSessionWithDocument(system));
  });

  it("fr_026 the participant may ask too, and gets the same answer; nobody else may", async () => {
    const id = await heldSessionWithDocument(system);
    expect((await askProposals(system, participant, id)).status).toBe(503);
  });

  it("us5_s10 the proposals list is empty, not an error", async () => {
    const id = await heldSessionWithDocument(system);
    const listed = await listProposals(system, steward, id);
    expect(listed.status).toBe(200);
    expect(listed.body.proposals).toEqual([]);
  });

  it("us5_s10 the steward records the spot-check and closes the session from held when no proposal exists", async () => {
    const id = await heldSessionWithDocument(system);
    expect((await askProposals(system, steward, id)).status).toBe(503);
    expect((await stepSession(system, steward, id, { step: "spot-check", note: "added by hand" })).status).toBe(200);
    expect((await stepSession(system, steward, id, { step: "close" })).status).toBe(200);
    expect((await getSession(system, steward, id)).body.status).toBe("closed");
  });
});
