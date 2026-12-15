// F-020 T041 (TS T-CNF-02; FR-013, FS-CAP-06, BI-17; CR-F020-04): a confirm with mixed outcomes, as U1 on the showcase email
// CAP-C37. One confirmed interaction holds the accepted and edited values and nothing that was rejected; the saved
// interaction carries no AI mark; a link whose role was accepted unchanged has role source `ai-confirmed`, an edited one `user`.
// Written before the code (T044): it fails until the confirm door takes the `ai` part.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, itemOwnedBy, logRowsOfProposal, prepareAiCapture, proposalStateOf, startAiCaptureSystem, START_LIMIT, valuesOf, valuesOfField } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, linksOf, openWithProposal, type OpenedWithProposal } from "../helpers/ai-capture-confirm";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { storedItem } from "../support/capture-calls";
import { rowsOf } from "../support/register-pack";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

type Request = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a request is edited freely by each test
const roleOf = (link: Record<string, unknown>): string => String(link._srih_role_value);
const personOf = (link: Record<string, unknown>): string => String(link._srih_person_value);

/** Sets the outcome of one shown value in a request. */
function decide(body: Request, valueId: string, valueState: "accepted" | "edited" | "rejected"): void {
  body.ai.outcomes = body.ai.outcomes.map((outcome: { valueId: string }) => (outcome.valueId === valueId ? { ...outcome, valueState } : outcome));
}

/** Another active role on the stakeholders' side than the ones the assistant proposed. */
function anotherRole(proposed: string[]): string {
  const found = rowsOf("srih_roles").find((row) => row.srih_active === true && row.srih_side === "stakeholder" && !proposed.includes(String(row.srih_roleid)));
  if (!found) throw new Error("The pack holds no other active stakeholder role.");
  return String(found.srih_roleid);
}

async function confirmedAs(opened: OpenedWithProposal, body: Request) {
  const commitmentsBefore = system.records.readRows("srih_commitments").length;
  const reply = await confirmWith(opened, body);
  expect(reply.status, reply.text).toBe(201);
  const interactionId = String(reply.body.interactionId);
  return { reply, interactionId, commitmentsBefore, links: linksOf(system, interactionId) };
}

describe("T-CNF-02 BI-17, FS-CAP-06 mixed outcomes on the showcase email", () => {
  it("fr_013 the interaction holds the accepted and edited values, and nothing that was rejected", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const roles = valuesOfField(opened.proposal, "roles");
    expect(roles.length, "the key gives the official two roles").toBeGreaterThanOrEqual(2);
    const { body } = acceptingEverything(opened);
    const [summary] = valuesOfField(opened.proposal, "summary");
    const editedSummary = `${String(summary.value.text)} Checked by the engager.`;
    body.fields = { summary: editedSummary };
    decide(body, summary.valueId, "edited");
    // The second role is rejected: its link is not in the request.
    decide(body, roles[1].valueId, "rejected");
    body.people = body.people.filter((entry: { person: string; role: string }) => !(entry.person === roles[1].value.personId && entry.role === roles[1].value.roleId));

    const { interactionId, commitmentsBefore, links } = await confirmedAs(opened, body);
    const row = system.records.readRow("srih_interactions", interactionId)!;
    expect(row).toMatchObject({ srih_status: "confirmed", srih_summary: editedSummary });
    const sentiment = valuesOfField(opened.proposal, "sentiment")[0];
    if (sentiment) expect(row.srih_sentiment).toBe(sentiment.value.sentiment);
    expect(links.some((link) => personOf(link) === roles[1].value.personId && roleOf(link) === roles[1].value.roleId), "the rejected role is not saved").toBe(false);
    expect(links.some((link) => personOf(link) === roles[0].value.personId && roleOf(link) === roles[0].value.roleId), "the accepted role is saved").toBe(true);
    expect(system.records.readRows("srih_commitments"), "no rejected draft became a commitment").toHaveLength(commitmentsBefore);
    expect(storedItem(system, opened.itemId).srih_status).toBe("confirmed");
  });

  it("fr_016 the second phase, run straight after the confirm, leaves one outcome on each log row and nothing on the item (CR-F020-03 b)", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const { body } = acceptingEverything(opened);
    await confirmedAs(opened, body);
    // The outcomes wait on the item only until the second phase writes them; after it they are in the log.
    expect(proposalStateOf(system, opened.itemId), "the item waits on nothing").toBeNull();
    const rows = logRowsOfProposal(system, opened.proposal);
    expect(rows.map((row) => row.srih_aisuggestionid).sort()).toEqual(valuesOf(opened.proposal).map((shown) => shown.valueId).sort());
    expect(rows.every((row) => ["accepted", "edited", "rejected"].includes(String(row.srih_action))), "each row has an outcome").toBe(true);
    expect(rows.filter((row) => row.srih_action === "rejected"), "the drafts are rejected").toHaveLength(valuesOfField(opened.proposal, "deadlines").length);
  });

  it("fr_013 the saved interaction shows no AI mark anywhere the user can read it", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const { body } = acceptingEverything(opened);
    const { interactionId } = await confirmedAs(opened, body);
    const [role] = valuesOfField(opened.proposal, "roles");
    const timeline = await callBackend(system, await system.tokenFor(U1), "POST", "/api/v1/timeline/query", { body: { recordType: "person", recordId: role.value.personId } });
    expect(timeline.status, timeline.text).toBe(200);
    expect(timeline.text).toContain(interactionId);
    expect(timeline.text).not.toMatch(/ai[ _-]?suggest|ai-confirmed/i);
    expect(JSON.stringify(system.records.readRow("srih_interactions", interactionId))).not.toMatch(/ai[ _-]?suggest|ai-confirmed/i);
  });
});

describe("T-CNF-02 FS 5.2 the role source of each link (AC-06)", () => {
  it("fs_rol_03 a role accepted unchanged is `ai-confirmed`; every other link of the interaction is `user`", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const roles = valuesOfField(opened.proposal, "roles");
    const { body } = acceptingEverything(opened);
    const { links } = await confirmedAs(opened, body);
    const proposed = new Set(roles.map((role) => `${String(role.value.personId)}|${String(role.value.roleId)}`));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      const fromAssistant = proposed.has(`${personOf(link)}|${roleOf(link)}`);
      expect(link.srih_rolesource, `${personOf(link)} ${roleOf(link)}`).toBe(fromAssistant ? "ai-confirmed" : "user");
    }
    expect(links.filter((link) => link.srih_rolesource === "ai-confirmed")).toHaveLength(roles.length);
  });

  it("fs_rol_03 a role the user changed is `user`, and the one accepted beside it stays `ai-confirmed`", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const roles = valuesOfField(opened.proposal, "roles");
    const { body } = acceptingEverything(opened);
    const other = anotherRole(roles.map((role) => String(role.value.roleId)));
    // The first role is edited: the official is linked with another role instead. The second stays as proposed.
    decide(body, roles[0].valueId, "edited");
    body.people = body.people.map((entry: { person: string; role: string }) =>
      (entry.person === roles[0].value.personId && entry.role === roles[0].value.roleId ? { ...entry, role: other } : entry));
    const { links } = await confirmedAs(opened, body);
    const ofOfficial = links.filter((link) => personOf(link) === roles[0].value.personId);
    expect(ofOfficial.find((link) => roleOf(link) === other)?.srih_rolesource).toBe("user");
    expect(ofOfficial.find((link) => roleOf(link) === roles[1].value.roleId)?.srih_rolesource).toBe("ai-confirmed");
    expect(ofOfficial.some((link) => roleOf(link) === roles[0].value.roleId), "the edited role is not saved as proposed").toBe(false);
  });
});
