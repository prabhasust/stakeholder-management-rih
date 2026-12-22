// F-045 T055 (T-SUG-07, T-SUG-10; FR-007, FR-014, DEC-F045-23, US2-11): two users deciding one suggestion, and a decision write that fails.
//   - T-SUG-07  Two Q4 users decide the same pair at once, in each combination (accept and accept, accept and reject, reject and accept,
//               reject and reject): one decision row, at most one active link, one audit entry for the decision, and the other user gets 409
//               `already_decided` with `decidedByRole` and `decidedOutcome`. The store's unique key is the real guard: a second test plants a
//               rival decision between an accept's link and its decision write (as a second server would), and the accept archives its own link.
//   - T-SUG-10  A decision write that fails after the link was made gives 503, keeps the link and writes no decision row; the pair shows under
//               links and not under suggestions; the next accept (same key, a new key, or another Q4 user) is 200 with one link and one
//               decision row; a reject of that pair is 409 `not_suggested`.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createFailureResult } from "../../../connectors/shared/result";
import { hubIdOfPackItem, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

let bench: JobBench;
let ITEM: string;

/** What the gateway wrapper does to the next decision write: fail it, or plant a rival decision just before it. */
const inject: { failNext: boolean; rival?: { user: string; outcome: "accepted" | "rejected"; kind: "person" | "issue"; target: string } } = { failNext: false };

interface KeyUser { hubUserId: string; mayAct?: boolean }
interface View {
  suggestions: { people: Array<{ personId: string }>; issues: Array<{ issueId: string }> };
  links: Array<{ linkId: string; linkSource: string; person?: { personId: string }; issue?: { issueId: string } }>;
}

beforeAll(async () => {
  bench = await startJobBench({
    wrapGateway: (gateway) => ({
      forUser(user, requestIdentifier) {
        const store = gateway.forUser(user, requestIdentifier);
        return {
          ...store,
          async createRecord(table, fields, callerId) {
            if (table === "watch-decision" && inject.failNext) {
              inject.failNext = false;
              return createFailureResult({ operation: "createRecord", category: "unavailable", durationMilliseconds: 0, retryCount: 0 });
            }
            if (table === "watch-decision" && inject.rival !== undefined) {
              const { user: rivalUser, outcome, kind, target } = inject.rival;
              inject.rival = undefined;
              const planted = await bench.harness.records.connector.createRecord(bench.harness.records.as(rivalUser), "watch-decision", { watchItem: ITEM, targetKind: kind, target, outcome });
              if (planted.status !== "success") throw new Error(`The rival decision was not planted: ${JSON.stringify(planted)}`);
            }
            return store.createRecord(table, fields, callerId);
          },
        };
      },
    }),
  });
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  ITEM = hubIdOfSourceItem("PACK-ITEM-720001");
});
afterAll(async () => { await bench?.close(); });

/** The hub id the watch read stored a feed item under. */
function hubIdOfSourceItem(sourceItemId: string): string {
  const mock = bench.harness.records.running;
  return String(mock.mock.readRows(mock.run.runId, "srih_watchitems").find((row) => row.srih_sourceitemid === sourceItemId)!.srih_watchitemid);
}

const keyUsers = () => bench.harness.answerKey().entries[0].users as KeyUser[];
const LEAD = () => keyUsers().filter((user) => user.mayAct)[0].hubUserId;
const STEWARD = () => keyUsers().filter((user) => user.mayAct)[1].hubUserId;
const ROLE = () => seededRoleIds("stakeholder")[0];

const rows = (entitySet: string) => bench.harness.records.running.mock.readRows(bench.harness.records.running.run.runId, entitySet);
const ofItem = (entitySet: string) => rows(entitySet).filter((row) => String(row._srih_watchitem_value ?? row._srih_artefact_value).toLowerCase() === ITEM.toLowerCase());
const decisionsFor = (target: string) => ofItem("srih_watchdecisions").filter((row) => String(row.srih_target).toLowerCase() === target.toLowerCase());
const activeLinksTo = (person: string) => ofItem("srih_links").filter((row) => String(row._srih_person_value).toLowerCase() === person.toLowerCase() && row.statecode === 0);
const allLinksTo = (person: string) => ofItem("srih_links").filter((row) => String(row._srih_person_value).toLowerCase() === person.toLowerCase());
const decide = (user: string, person: string, outcome: "accept" | "reject", key: string = randomUUID()) =>
  bench.harness.callDoor(user, "POST", `/items/${ITEM}/decisions`, { body: { targetKind: "person", targetId: person, outcome, ...(outcome === "accept" ? { role: ROLE() } : {}) }, headers: { idempotencyKey: key } });
const view = async (user: string) => (await bench.harness.callDoor(user, "GET", `/items/${ITEM}`)).body as View;
const decisionEntries = () => rows("srih_accesslogentries").filter((row) => /door=suggestion(Accepted|Rejected)/.test(String(row.srih_detail)));

describe("T-SUG-07 two users decide at once (fr_007, fr_014, US2-11)", () => {
  const combos: Array<["accept" | "reject", "accept" | "reject", string]> = [
    ["accept", "accept", "PACK-PER-3001"], ["accept", "reject", "PACK-PER-3002"], ["reject", "accept", "PACK-PER-3003"], ["reject", "reject", "PACK-PER-3004"],
  ];
  for (const [first, second, packPerson] of combos) {
    it(`fr_007 ${first} by the S&E Lead and ${second} by the Data Steward at once: one decision, at most one link, one entry, and the other told already_decided`, async () => {
      const person = hubIdOfPackItem(packPerson);
      const entriesBefore = decisionEntries().length;
      const replies = await Promise.all([decide(LEAD(), person, first), decide(STEWARD(), person, second)]);
      const won = replies.filter((reply) => reply.status === 200);
      const lost = replies.filter((reply) => reply.status === 409);
      expect([won.length, lost.length]).toEqual([1, 1]);
      expect(lost[0].body).toMatchObject({ kind: "refused", reason: "already_decided", decidedOutcome: expect.stringMatching(/^(accepted|rejected)$/) });
      expect(String((lost[0].body as { decidedByRole: string }).decidedByRole).length).toBeGreaterThan(0);

      const decisions = decisionsFor(person);
      expect(decisions).toHaveLength(1);
      expect((lost[0].body as { decidedOutcome: string }).decidedOutcome).toBe(decisions[0].srih_outcome);
      const winnerIs = replies[0].status === 200 ? LEAD() : STEWARD();
      expect(String(decisions[0]._srih_decidedby_value).toLowerCase()).toBe(winnerIs.toLowerCase());
      expect(activeLinksTo(person).length).toBe(decisions[0].srih_outcome === "accepted" ? 1 : 0);
      expect(decisionEntries().length - entriesBefore).toBe(1);
    });
  }

  it("fr_007 a decision that reaches the store after a rival's (a second server) is refused by the store's unique key, and the accept archives the link it made", async () => {
    const person = hubIdOfPackItem("PACK-PER-3005");
    inject.rival = { user: STEWARD(), outcome: "rejected", kind: "person", target: person };
    const reply = await decide(LEAD(), person, "accept");
    expect(reply.status, JSON.stringify(reply.body)).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "already_decided", decidedOutcome: "rejected" });
    expect(decisionsFor(person)).toHaveLength(1);
    expect(decisionsFor(person)[0].srih_outcome).toBe("rejected");
    expect(activeLinksTo(person)).toHaveLength(0);
    expect(allLinksTo(person)).toHaveLength(1);
    expect(allLinksTo(person)[0].statecode).toBe(1);
    expect((await view(STEWARD())).links.some((link) => link.person?.personId === person)).toBe(false);
  });

  it("fr_007 an accept that loses to another accept keeps the one link of the winner and makes no second one", async () => {
    const person = hubIdOfPackItem("PACK-PER-3006");
    const winnerLink = await bench.harness.records.connector.createRecord(bench.harness.records.as(STEWARD()), "link", {
      person, artefact: `watch-item:${ITEM}`, role: ROLE(), linkType: "mentioned", roleSource: "user", linkDate: "2026-12-18",
    });
    expect(winnerLink.status, JSON.stringify(winnerLink)).toBe("success");
    inject.rival = { user: STEWARD(), outcome: "accepted", kind: "person", target: person };
    const reply = await decide(LEAD(), person, "accept");
    expect(reply.status, JSON.stringify(reply.body)).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "already_decided", decidedOutcome: "accepted" });
    expect(decisionsFor(person)).toHaveLength(1);
    expect(activeLinksTo(person)).toHaveLength(1);
  });
});

describe("T-SUG-10 the decision write fails after the link was made (fr_007, DEC-F045-23)", () => {
  // The other consultation of the same publisher: its decisions are its own, so the people of the cases above are free again.
  beforeAll(() => { ITEM = hubIdOfSourceItem("PACK-ITEM-730001"); });

  async function failAfterLink(user: string, packPerson: string, key: string): Promise<string> {
    const person = hubIdOfPackItem(packPerson);
    inject.failNext = true;
    const failed = await decide(user, person, "accept", key);
    expect(failed.status, JSON.stringify(failed.body)).toBe(503);
    expect(activeLinksTo(person)).toHaveLength(1);
    expect(decisionsFor(person)).toHaveLength(0);
    const after = await view(LEAD());
    expect(after.suggestions.people.map((entry) => entry.personId)).not.toContain(person);
    expect(after.links.some((link) => link.person?.personId === person)).toBe(true);
    return person;
  }

  it("fr_007 the next accept with the same key finishes it: 200, one link and one decision row", async () => {
    const key = randomUUID();
    const person = await failAfterLink(LEAD(), "PACK-PER-3001", key);
    const again = await decide(LEAD(), person, "accept", key);
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    expect(activeLinksTo(person)).toHaveLength(1);
    expect(decisionsFor(person)).toHaveLength(1);
    expect(decisionsFor(person)[0].srih_outcome).toBe("accepted");
  });

  it("fr_007 the next accept with a new key finishes it", async () => {
    const person = await failAfterLink(LEAD(), "PACK-PER-3002", randomUUID());
    const again = await decide(LEAD(), person, "accept");
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    expect(activeLinksTo(person)).toHaveLength(1);
    expect(decisionsFor(person)).toHaveLength(1);
  });

  it("fr_007 the next accept by another Q4 user finishes it, with that user as who", async () => {
    const person = await failAfterLink(LEAD(), "PACK-PER-3003", randomUUID());
    const again = await decide(STEWARD(), person, "accept");
    expect(again.status, JSON.stringify(again.body)).toBe(200);
    expect(activeLinksTo(person)).toHaveLength(1);
    expect(decisionsFor(person)).toHaveLength(1);
    expect(String(decisionsFor(person)[0]._srih_decidedby_value).toLowerCase()).toBe(STEWARD().toLowerCase());
  });

  it("fr_007 a reject of a pair that is linked with no decision is 409 not_suggested and changes nothing", async () => {
    const person = await failAfterLink(LEAD(), "PACK-PER-3004", randomUUID());
    const reply = await decide(STEWARD(), person, "reject");
    expect(reply.status, JSON.stringify(reply.body)).toBe(409);
    expect(reply.body).toMatchObject({ kind: "refused", reason: "not_suggested" });
    expect(activeLinksTo(person)).toHaveLength(1);
    expect(decisionsFor(person)).toHaveLength(0);
  });
});
