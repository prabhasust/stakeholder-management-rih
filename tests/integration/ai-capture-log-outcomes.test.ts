// F-020 T049 (TS T-LOG-03; FR-016, IT-11): after a confirm (and its second phase) every AI Suggestion log row of the item has exactly
// one outcome, the one the answer key gives for the scripted path (`actionOnConfirm`), and an accepted or edited row points at
// a record that exists: the interaction, one of its links, or a commitment. A rejected row stays on the capture item.
// The scripted path is the key's: every value accepted, and both drafts edited (the pack proposes no owner, so the user names
// one; the soft draft also gets its due date). U1 on the showcase email CAP-C37.
// Written before the code (T052): it fails until the second phase records the outcomes.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { aiUsers, canonical, expectedFor, itemOwnedBy, logRowsOfProposal, prepareAiCapture, proposalStateOf, startAiCaptureSystem, START_LIMIT, valuesOfField } from "../helpers/ai-capture-door";
import { acceptingEverything, confirmWith, openWithProposal, type OpenedWithProposal } from "../helpers/ai-capture-confirm";
import { commitmentRows, decide, draftsOf, entryOf, runFollowUps, withCommitments } from "../helpers/ai-capture-commitments";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
const CASE = "CAP-C37";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

type Request = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a request is edited freely by each test

/** Both drafts edited, as the key's path has them: an owner for each, and the soft one's due date. */
function theKeysPath(opened: OpenedWithProposal): Request {
  const { hard, soft } = draftsOf(opened);
  const { body } = acceptingEverything(opened);
  decide(body, hard.valueId, "edited");
  decide(body, soft.valueId, "edited");
  withCommitments(body, [entryOf(system, hard, { owner: U1 }), entryOf(system, soft, { owner: U1, dueDate: "2027-01-29" })]);
  return body;
}

/** A row in the key's form: its field and its value, with the JSON values in a fixed key order. */
const formOf = (field: string, value: unknown): string => {
  const text = String(value ?? "");
  return field === "roles" || field === "deadlines" ? `${field}|${canonical(JSON.parse(text))}` : `${field}|${text}`;
};

const TABLES: Record<string, string> = { interaction: "srih_interactions", link: "srih_links", commitment: "srih_commitments" };

describe("T-LOG-03 IT-11 one outcome for each row, as the key says", () => {
  it("fr_016 every row has one action equal to the key's `actionOnConfirm`, after the confirm and a follow-up run", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const saved = await confirmWith(opened, theKeysPath(opened));
    expect(saved.status, saved.text).toBe(201);
    expect((await runFollowUps(system, U1)).status).toBe(200);

    const key = expectedFor(CASE, U1).expectedLogRows;
    const rows = logRowsOfProposal(system, opened.proposal);
    expect(rows, "one row for each of the key's rows").toHaveLength(key.length);
    const actionOf = new Map(key.map((row) => [formOf(row.field, row.suggestedValue), row.actionOnConfirm]));
    for (const row of rows) {
      expect(row.srih_action, `${String(row.srih_field)}`).toBe(actionOf.get(formOf(String(row.srih_field), row.srih_suggestedvalue)));
    }
    expect(proposalStateOf(system, opened.itemId)).toBeNull();
  });

  it("fr_016 accepted and edited rows point at an interaction, a link or a commitment that exists", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const commitmentsBefore = commitmentRows(system).length;
    const saved = await confirmWith(opened, theKeysPath(opened));
    const interactionId = String(saved.body.interactionId);
    expect(commitmentRows(system), "both edited drafts became commitments").toHaveLength(commitmentsBefore + 2);

    for (const row of logRowsOfProposal(system, opened.proposal)) {
      const [kind, id] = String(row.srih_targetrecord).split(":");
      const field = String(row.srih_field);
      expect(["accepted", "edited"], field).toContain(row.srih_action);
      expect(Object.keys(TABLES), `${field} targets ${String(row.srih_targetrecord)}`).toContain(kind);
      expect(system.records.readRow(TABLES[kind], id), `${String(row.srih_targetrecord)} exists`).toBeDefined();
      if (field === "deadlines") expect(kind).toBe("commitment");
      if (field === "roles") expect(kind).toBe("link");
      if (field === "summary" || field === "topics" || field === "sentiment") expect(id.toLowerCase()).toBe(interactionId.toLowerCase());
    }
  });

  it("fr_016 a rejected row keeps the capture item as its target", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy(CASE, U1));
    const { body } = acceptingEverything(opened);
    const [topic] = valuesOfField(opened.proposal, "topics");
    decide(body, topic.valueId, "rejected");
    body.topics = body.topics.filter((id: string) => id !== topic.value.topicId);
    const saved = await confirmWith(opened, body);
    expect(saved.status, saved.text).toBe(201);

    const rows = logRowsOfProposal(system, opened.proposal);
    const rejected = rows.filter((row) => row.srih_action === "rejected");
    expect(rejected.length, "the topic and the two drafts").toBeGreaterThanOrEqual(3);
    for (const row of rejected) expect(row.srih_targetrecord, String(row.srih_field)).toBe(`capture-item:${opened.itemId}`);
    expect(rows.every((row) => ["accepted", "edited", "rejected"].includes(String(row.srih_action)))).toBe(true);
  });
});
