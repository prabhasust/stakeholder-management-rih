// F-033 T079 (TS-18; FR-024, FR-029, FS-KCS-02, FS-ACC-05, NFR-PRV-04, BI-018, US5-s4 to US5-s7, SC-005): the participant decides the proposals a
// test-only source wrote from the scripted transcript. Accept and edit each create exactly one record (a person through F-014's
// path, an interaction through F-016's); reject creates none; a decision by anyone else is 403 and logged; a person already in the hub
// is offered as `linkTo`; an opinion value stays in a field only the column profile opens; issue and state of play are 409
// `not_available_yet`; the last decision moves the session to `confirmed`.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { bindProposalSource } from "../../services/bff/src/knowledge/proposal-source";
import type { StartedSystem } from "../helpers/started-system";
import {
  startKnowledgeSystem, askProposals, decideProposal, getSession, heldSessionWithDocument, listProposals, otherEngager, participant, steward,
} from "../support/knowledge-calls";
import { KEY_EXTRACTION, testProposalSource } from "../support/proposal-source";

let system: StartedSystem;
beforeAll(async () => { system = await startKnowledgeSystem(); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { system.records.reset(); await system.runInternalPeopleSync(); });
afterEach(() => { bindProposalSource(undefined); });

const NEW_PERSON = { proposalKind: "person", proposedValues: { givenName: "Zara", familyName: "Synthetic-Newcomer" }, sourcePassage: "Participant (Madeline Gallagher): Zara Synthetic-Newcomer is new." } as const;
const people = () => system.records.readRows("contacts");
const interactions = () => system.records.readRows("srih_interactions");
type Proposal = { id: string; version: string; proposalKind: string; status: string; linkTo?: string; proposedValues: Record<string, unknown>; maskedFields: string[]; sourcePassage: string; aiSuggested: boolean };

/** A held session with the transcript, proposals asked by the steward, and the participant's list of them. */
async function proposed(extra: readonly (typeof NEW_PERSON)[] = []) {
  bindProposalSource(testProposalSource(extra));
  const id = await heldSessionWithDocument(system);
  const asked = await askProposals(system, steward, id);
  expect(asked.status, asked.text).toBe(200);
  const listed = await listProposals(system, participant, id);
  expect(listed.status, listed.text).toBe(200);
  return { id, proposals: listed.body.proposals as Proposal[] };
}
const ofKind = (proposals: Proposal[], kind: string) => proposals.filter((proposal) => proposal.proposalKind === kind);

describe("TS-18 asking for proposals", () => {
  it("fr_024 writes one proposal for each thing the key extracts, each marked AI suggested with its source passage, and the session is proposed", async () => {
    const { id, proposals } = await proposed();
    expect(ofKind(proposals, "person")).toHaveLength(KEY_EXTRACTION.people.length);
    expect(ofKind(proposals, "interaction")).toHaveLength(1);
    expect(ofKind(proposals, "issue")).toHaveLength(KEY_EXTRACTION.issues.length);
    expect(ofKind(proposals, "state-of-play")).toHaveLength(KEY_EXTRACTION.stateOfPlay.length);
    for (const proposal of proposals) {
      expect(proposal).toMatchObject({ aiSuggested: true, status: "open" });
      expect(proposal.sourcePassage.length).toBeGreaterThan(0);
    }
    expect((await getSession(system, participant, id)).body).toMatchObject({ status: "proposed", recordsProposed: proposals.length, recordsConfirmed: 0 });
  });

  it("fr_024 a repeat of the request does not write the proposals twice", async () => {
    const { id, proposals } = await proposed();
    const again = await askProposals(system, steward, id);
    expect(again.status).toBe(409);
    expect((await listProposals(system, participant, id)).body.proposals).toHaveLength(proposals.length);
  });

  it("fs_kcs_02 a person already in the hub that the participant may open is offered as linkTo, never as a new person", async () => {
    const { proposals } = await proposed();
    const leon = ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "McAllister")!;
    expect(leon.linkTo).toBe("5eed0002-0000-4000-8000-000000003032");
  });

  it("fs_kcs_02 a person the hub does not hold has no linkTo", async () => {
    const { proposals } = await proposed([NEW_PERSON]);
    expect(ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "Synthetic-Newcomer")?.linkTo).toBeUndefined();
  });

  it("fs_acc_05 a user who may not open the session gets 404 for its proposals", async () => {
    const { id } = await proposed();
    expect((await listProposals(system, otherEngager, id)).status).toBe(404);
  });
});

describe("TS-18 deciding", () => {
  it("fs_acc_05 a decision by anyone but the participant is 403 and logged, and decides nothing", async () => {
    const { id, proposals } = await proposed([NEW_PERSON]);
    const target = ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "Synthetic-Newcomer")!;
    for (const user of [steward, otherEngager]) {
      const reply = await decideProposal(system, user, id, target, { decision: "accept" });
      expect([403, 404], user.roles.join("+")).toContain(reply.status);
      if (reply.status === 403) expect(system.records.accessLogRows().some((entry) => entry.srih_requestid === reply.requestId), "the refusal is logged").toBe(true);
    }
    expect((await decideProposal(system, steward, id, target, { decision: "accept" })).status).toBe(403);
    expect(people().filter((row) => row.lastname === "Synthetic-Newcomer")).toHaveLength(0);
    expect(((await listProposals(system, participant, id)).body.proposals as Proposal[]).every((proposal) => proposal.status === "open")).toBe(true);
  });

  it("fr_024 accepting a new person creates exactly one person, as the participant, and the proposal records it", async () => {
    const { id, proposals } = await proposed([NEW_PERSON]);
    const target = ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "Synthetic-Newcomer")!;
    const before = people().length;
    const reply = await decideProposal(system, participant, id, target, { decision: "accept" });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ status: "accepted", sessionStatus: "proposed" });
    expect(people()).toHaveLength(before + 1);
    const made = people().find((row) => row.contactid === reply.body.createdRecord)!;
    expect(made).toMatchObject({ firstname: "Zara", lastname: "Synthetic-Newcomer" });
    expect(system.records.accessLogRows().some((entry) => entry.srih_requestid === reply.requestId), "the outcome is logged").toBe(true);
  });

  it("fr_024 accepting a person who is already in the hub creates no second person and names the existing one", async () => {
    const { id, proposals } = await proposed();
    const leon = ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "McAllister")!;
    const before = people().length;
    const reply = await decideProposal(system, participant, id, leon, { decision: "accept" });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.createdRecord).toBe("5eed0002-0000-4000-8000-000000003032");
    expect(people()).toHaveLength(before);
  });

  it("fr_024 editing changes the values first and creates exactly one record with them", async () => {
    const { id, proposals } = await proposed([NEW_PERSON]);
    const target = ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "Synthetic-Newcomer")!;
    const reply = await decideProposal(system, participant, id, target, { decision: "edit", editedValues: { givenName: "Zarah", familyName: "Synthetic-Newcomer" } });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.status).toBe("edited");
    expect(people().filter((row) => row.lastname === "Synthetic-Newcomer").map((row) => row.firstname)).toEqual(["Zarah"]);
  });

  it("fr_024 accepting the interaction creates exactly one interaction owned by the participant, in the session's scope and level", async () => {
    const { id, proposals } = await proposed();
    const [proposal] = ofKind(proposals, "interaction");
    const before = interactions().length;
    const reply = await decideProposal(system, participant, id, proposal, { decision: "accept" });
    expect(reply.status, reply.text).toBe(200);
    expect(interactions()).toHaveLength(before + 1);
    const made = interactions().find((row) => row.srih_interactionid === reply.body.createdRecord)!;
    expect(made).toMatchObject({ srih_subject: KEY_EXTRACTION.topics.join(", ") });
    expect(JSON.stringify(made), "owned by the participant").toContain(participant.hubUserId);
  });

  it("fr_024 rejecting creates nothing and the proposal is rejected", async () => {
    const { id, proposals } = await proposed([NEW_PERSON]);
    const target = ofKind(proposals, "person").find((proposal) => proposal.proposedValues.familyName === "Synthetic-Newcomer")!;
    const before = { people: people().length, interactions: interactions().length };
    const reply = await decideProposal(system, participant, id, target, { decision: "reject" });
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ status: "rejected" });
    expect(reply.body.createdRecord).toBeUndefined();
    expect({ people: people().length, interactions: interactions().length }).toEqual(before);
  });

  it("fr_024 a proposal is decided once: a second decision is wrong_status", async () => {
    const { id, proposals } = await proposed();
    const [proposal] = ofKind(proposals, "interaction");
    await decideProposal(system, participant, id, proposal, { decision: "reject" });
    const fresh = ((await listProposals(system, participant, id)).body.proposals as Proposal[]).find((candidate) => candidate.id === proposal.id)!;
    const again = await decideProposal(system, participant, id, fresh, { decision: "accept" });
    expect(again.status).toBe(409);
    expect(again.text).toContain("wrong_status");
  });

  it("bi_018 an issue or a state of play cannot be added from a session yet: 409 not_available_yet, nothing created", async () => {
    const { id, proposals } = await proposed();
    for (const kind of ["issue", "state-of-play"]) {
      const [proposal] = ofKind(proposals, kind);
      const reply = await decideProposal(system, participant, id, proposal, { decision: "accept" });
      expect(reply.status, kind).toBe(409);
      expect(reply.text).toContain("not_available_yet");
    }
    expect(((await listProposals(system, participant, id)).body.proposals as Proposal[]).filter((proposal) => ["issue", "state-of-play"].includes(proposal.proposalKind)).every((proposal) => proposal.status === "open")).toBe(true);
  });

  it("us5_s7 the last decision moves the session to confirmed and the session counts what was confirmed", async () => {
    const { id, proposals } = await proposed();
    let confirmed = 0;
    for (const proposal of proposals) {
      const reject = ["issue", "state-of-play"].includes(proposal.proposalKind) || proposal.proposalKind === "person";
      const reply = await decideProposal(system, participant, id, proposal, { decision: reject ? "reject" : "accept" });
      expect(reply.status, `${proposal.proposalKind} ${reply.text}`).toBe(200);
      if (!reject) confirmed += 1;
      const expectedStatus = proposal === proposals.at(-1) ? "confirmed" : "proposed";
      expect(reply.body.sessionStatus).toBe(expectedStatus);
    }
    expect((await getSession(system, participant, id)).body).toMatchObject({ status: "confirmed", recordsProposed: proposals.length, recordsConfirmed: confirmed });
  });
});

describe("TS-18 opinion values", () => {
  it("fs_acc_05 an opinion value is shown to a viewer who holds the column profile and is masked, by name, for one who does not", async () => {
    const { id } = await proposed();
    let maskedViewers = 0;
    for (const viewer of [participant, steward]) {
      const [proposal] = ofKind((await listProposals(system, viewer, id)).body.proposals as Proposal[], "interaction");
      const shown = Object.hasOwn(proposal.proposedValues, "stakeholderViews");
      // Shown or masked, never both and never neither; a masked value is named and is nowhere in the reply.
      expect(shown, viewer.roles.join("+")).toBe(proposal.maskedFields.length === 0);
      expect(shown, `${viewer.roles.join("+")} holds the column profile: ${viewer.holdsColumnProfile}`).toBe(viewer.holdsColumnProfile);
      if (!shown) {
        maskedViewers += 1;
        expect(JSON.stringify(proposal)).not.toContain(String(KEY_EXTRACTION.stateOfPlay[0]));
      }
    }
    expect(maskedViewers, "at least one reader of the pack lacks the profile").toBeGreaterThan(0);
  });

  it("nfr_prv_04 an opinion value is written to the interaction only when the participant may see that field", async () => {
    const { id, proposals } = await proposed();
    const [proposal] = ofKind(proposals, "interaction");
    const reply = await decideProposal(system, participant, id, proposal, { decision: "accept" });
    expect(reply.status, reply.text).toBe(200);
    const made = interactions().find((row) => row.srih_interactionid === reply.body.createdRecord)!;
    const holds = participant.holdsColumnProfile;
    expect(JSON.stringify(made).includes(String(KEY_EXTRACTION.stateOfPlay[0]))).toBe(holds);
  });
});
