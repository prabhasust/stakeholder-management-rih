// F-020 T029 (TS T-CHK-02 to T-CHK-05; PC-02 to PC-05; FR-005, FS-ACC-03, FS-DM-01, BRU-13, NFR-AI-05): a value that is
// well formed but wrong for the register is dropped before it is shown, and no row is written for it (DEC-F020-09).
//   PC-02 an organisation that is not the person's current one      PC-03 a role on the wrong side, and a retired role
//   PC-04 a topic outside the taxonomy, and an inactive topic        PC-05 sentiment `mixed`, and a word not on the scale
// CAP-C40 holds the pack's own out-of-rule values (a wrong-side role, a retired role, a topic outside the taxonomy and
// sentiment `mixed`); the checks that the pack does not script (PC-02, the inactive topic, an unknown sentiment word) are
// scripted here with the assistant mock's test-only override. Written before the checks (T034): it fails until the door is built.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  aiUsers, expectedFor, itemOwnedBy, keyCase, keyForms, logRowsOf, openAndRequest, prepareAiCapture, scriptReply, seedReplyOf, shownForms,
  startAiCaptureSystem, START_LIMIT, topicIds, valuesOfField,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const SHOWCASE = "CAP-C37";
const OUT_OF_RULE = "CAP-C40";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** The key's rows for U1 in the same form as a reply, without the rows of one field. */
const keyFormsWithout = (caseId: string, field: string): string[] => keyForms({ ...expectedFor(caseId, U1), expectedProposal: expectedFor(caseId, U1).expectedProposal.filter((row) => row.field !== field) });
const rowsOfField = (itemId: string, field: string) => logRowsOf(system, itemId).filter((row) => row.srih_field === field);

describe("T-CHK-02 PC-02 an organisation that is not the person's current organisation", () => {
  it("fr_005 is dropped: no organisation is shown or stored, and the other values are the key's", async () => {
    const { people } = keyCase(SHOWCASE).groundTruth;
    const own = expectedFor(SHOWCASE, U1).expectedProposal.find((row) => row.field === "organisations")!.value;
    // An organisation U1 may open, taken from another case of the key, and not the official's own.
    const other = keyCase("CAP-C41").perUser.find((entry) => entry.hubUserId === U1)!.expectedProposal.find((row) => row.field === "organisations")!.value;
    expect(other, "the other organisation is not the official's").not.toBe(own);
    scriptReply(system, SHOWCASE, (reply) => ({ ...reply, organisations: [{ organisationId: other, personId: people[0] }] }));

    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "organisations")).toEqual([]);
    expect(shownForms(reply)).toEqual(keyFormsWithout(SHOWCASE, "organisations"));
    expect(rowsOfField(itemId, "organisations")).toEqual([]);
  });
});

describe("T-CHK-03 PC-03 a role on the wrong side and a retired role", () => {
  it("fr_005 CAP-C40: both are dropped and leave no row; the role the key allows is shown", async () => {
    const itemId = itemOwnedBy(OUT_OF_RULE, U1);
    const allowed = new Set(keyCase(OUT_OF_RULE).groundTruth.rolePerPerson.map((role) => role.roleId));
    const scripted = (seedReplyOf(OUT_OF_RULE).roles as Array<{ roleId: string }>).map((role) => role.roleId);
    const outOfRule = scripted.filter((roleId) => !allowed.has(roleId));
    expect(outOfRule, "the case scripts a wrong-side role and a retired role").toHaveLength(2);

    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(OUT_OF_RULE, U1)));
    for (const roleId of outOfRule) {
      expect(reply.text, roleId).not.toContain(roleId);
      expect(JSON.stringify(logRowsOf(system, itemId)), roleId).not.toContain(roleId);
    }
  });
});

describe("T-CHK-04 PC-04 a topic outside the taxonomy and an inactive topic", () => {
  it("fr_005 CAP-C40: the topic no row holds is dropped and leaves no row", async () => {
    const itemId = itemOwnedBy(OUT_OF_RULE, U1);
    const kept = new Set(keyCase(OUT_OF_RULE).groundTruth.topics);
    const outside = (seedReplyOf(OUT_OF_RULE).topics as Array<{ topicId: string }>).map((topic) => topic.topicId).filter((topicId) => !kept.has(topicId));
    expect(outside, "the case scripts a topic outside the taxonomy").toHaveLength(1);

    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "topics").map((shown) => shown.value.topicId).sort()).toEqual([...kept].sort());
    expect(JSON.stringify(logRowsOf(system, itemId))).not.toContain(outside[0]);
  });

  it("fr_005 an inactive topic of the taxonomy is dropped too", async () => {
    const [inactive] = topicIds(false);
    expect(inactive, "the taxonomy holds a topic that is no longer active").toBeDefined();
    scriptReply(system, SHOWCASE, (reply) => ({ ...reply, topics: [...reply.topics, { topicId: inactive }] }));
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(SHOWCASE, U1)));
    expect(JSON.stringify(logRowsOf(system, itemId))).not.toContain(inactive);
  });
});

describe("T-CHK-05 PC-05 sentiment must be on the scale", () => {
  it("fr_005 CAP-C40: `mixed` is dropped: no sentiment is shown and no row is stored for it", async () => {
    expect(seedReplyOf(OUT_OF_RULE).sentiment, "the case scripts mixed").toBe("mixed");
    const itemId = itemOwnedBy(OUT_OF_RULE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "sentiment")).toEqual([]);
    expect(rowsOfField(itemId, "sentiment")).toEqual([]);
  });

  it("fr_005 a word that is not on the scale is dropped the same way", async () => {
    scriptReply(system, SHOWCASE, (reply) => ({ ...reply, sentiment: "ecstatic" }));
    const itemId = itemOwnedBy(SHOWCASE, U1);
    const reply = await openAndRequest(system, U1, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(shownForms(reply)).toEqual(keyFormsWithout(SHOWCASE, "sentiment"));
    expect(rowsOfField(itemId, "sentiment")).toEqual([]);
  });
});
