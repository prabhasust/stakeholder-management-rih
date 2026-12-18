// More kept files than one change set holds (TS-49; FR-021, FR-024, FR-030). CAP-C01's email is given many files in the
// mail mock (its seed holds at most 10 a message) and confirmed with them all kept.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { attachmentKeyOf } from "../../services/bff/src/capture/fit-to-column";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  alertReasonsFor, belowHttp, letterMessageId, MINUTE, openedLetterEmail, waitingRowsOf, type Row,
} from "../support/capture-attachments";
import { confirmBodyOf, firstOf } from "../support/capture-calls";
import { f034RowIdsOf } from "../support/f034-admin-rows";
import { activeRole, externalPersonOf, internalPersonOf, seededTopics } from "../support/interaction-writes";

vi.setConfig({ testTimeout: 60_000 });

let system: StartedSystem;
let seededFiles: Array<Record<string, unknown>>;
const owner = () => firstOf("CAP-C01").userId;

/** Replaces the email's files with copies of its letter, named file-0.txt onwards. */
function giveFiles(count: number): void {
  system.changeMailMessage(owner(), letterMessageId(), (message) => {
    message.attachments = Array.from({ length: count }, (_, index) =>
      ({ ...seededFiles[0], id: `bulk-${index}`, name: `file-${index}.txt` }));
  });
}

beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  system.changeMailMessage(owner(), letterMessageId(), (message) => { seededFiles = structuredClone(message.attachments); });
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => startAgain());

/** The seeded records and email again. A confirm needs a person of our organisation, so they are put back too. */
async function startAgain(): Promise<void> {
  system.records.reset();
  await system.runInternalPeopleSync();
  system.changeMailMessage(owner(), letterMessageId(), (message) => { message.attachments = structuredClone(seededFiles); });
}

/**
 * 27 links and every active topic of the earlier pack (it has 6; the door takes 10). F-034, merged after F-018, adds four
 * topics of its own (FR-033, data-model.md section 11); they are left out by id, so the set sizes below stay the same.
 */
function mostLinks() {
  const others: string[] = [];
  for (let index = 0; index < 26; index += 1) others.push(externalPersonOf(owner(), others).id);
  const f034Topics = f034RowIdsOf("srih_topics", "srih_topicid");
  return {
    people: [
      ...others.map((person) => ({ person, role: activeRole("stakeholder").id })),
      { person: internalPersonOf(owner()).id, role: activeRole("client").id },
    ],
    topics: seededTopics().filter((topic) => topic.active && !f034Topics.has(topic.id)).slice(0, 10).map((topic) => topic.id),
  };
}

/**
 * Confirms the email keeping `count` files, at the present time.
 * @param failingSet the number of the change set that gets no further than this test (1 is the confirm itself)
 */
async function confirmEmail(count: number, { changes = {}, failingSet = 0 }: { changes?: Row; failingSet?: number } = {}) {
  const { userId, review } = await openedLetterEmail(system);
  giveFiles(count);
  const attachments = Array.from({ length: Math.min(count, 250) }, (_, index) =>
    ({ attachmentKey: attachmentKeyOf(`bulk-${index}`), keep: true }));
  const now = new Date();
  const request = belowHttp(system, userId, now);
  const sizes: number[] = [];
  const write = request.reader.applyChangeSet.bind(request.reader);
  request.reader.applyChangeSet = async (writes) => {
    sizes.push(writes.length);
    if (sizes.length !== failingSet) return write(writes);
    return { status: "failure", operation: "applyChangeSet", error: { category: "unavailable", retryable: true }, durationMilliseconds: 0, retryCount: 0 };
  };
  const reply = await request.confirm(review.body.id, review.body.version, { ...confirmBodyOf(review), ...changes, attachments });
  const rows = () => waitingRowsOf(system, reply.interactionId);
  return {
    ...reply, sizes,
    retryAt: (minutes: number) => belowHttp(system, userId, new Date(now.getTime() + minutes * MINUTE)).retryDue(),
    references: () => rows().filter((row) => row.attachmentRef),
    remainder: () => rows().find((row) => !row.attachmentRef),
  };
}

const storedOf = (rows: Row[]) => rows.filter((row) => row.attachmentState === "stored").length;
const bulkDocuments = () => system.records.readRows("srih_documents")
  .map((row) => String(row.srih_title)).filter((title) => title.startsWith("file-"));
const keysOwed = (row: Row | undefined) => String(row?.pendingFileKeys ?? "").length / 16;

describe("TS-49 250 files, 27 links and every topic", () => {
  it("fr_021 every file gets one reference, 10 are tried at confirm and the retries store the rest, each once", async () => {
    const confirmed = await confirmEmail(250, { changes: mostLinks() });

    // An email has no rate record. With 6 topics, 24 references fit beside the interaction (data-model §9.2).
    // F-035 (DEC-F035-09 option a, interaction-entries.ts) writes the activity entries of a confirmed interaction in sets of
    // their own BEFORE the interaction's set: here 43, one for each of the 27 linked people and 16 organisations. The sets of
    // references follow, and each still holds at most 60 writes.
    expect(confirmed.sizes.slice(0, 5)).toEqual([43, 60, 60, 60, 60]);
    expect(confirmed.references()).toHaveLength(250);
    expect(new Set(confirmed.references().map((row) => row.id)).size).toBe(250);
    expect(confirmed.remainder()).toMatchObject({ state: "archived" });
    expect(storedOf(confirmed.references())).toBe(10);
    expect(confirmed.attachments).toHaveLength(250);
    expect(confirmed.attachments.filter((file) => file.state === "stored")).toHaveLength(10);

    await expect(confirmed.retryAt(1)).resolves.toMatchObject({ state: "ran", stored: 10 });
    for (let tick = 2; tick <= 26; tick += 1) await confirmed.retryAt(tick);
    expect(storedOf(confirmed.references())).toBe(250);
    expect(bulkDocuments()).toHaveLength(250);
    expect(new Set(bulkDocuments()).size).toBe(250);
    const path = `/api/v1/interactions/${confirmed.interactionId}/documents`;
    const listed = await callBackend(system, await system.tokenFor(owner()), "GET", path, {});
    expect(listed.status, listed.text).toBe(200);
    expect(new Set((listed.body.documents as Row[]).map((document) => document.id)).size).toBe(250);
  }, 400_000);

  it("fr_030 a message with 251 files is refused and nothing is saved", async () => {
    const before = system.records.readRows("srih_interactions").length;
    await expect(confirmEmail(251)).rejects.toThrow(/source_unavailable/);
    expect(system.records.readRows("srih_interactions")).toHaveLength(before);
  });
});

describe("TS-49 follow-up sets that fail", () => {
  /** The second follow-up set fails, so the files after the first one are still owed on the remainder row. */
  const confirmWithBrokenFollowUp = () => confirmEmail(150, { failingSet: 3 });

  it("fr_024 the interaction is saved, and the next retry writes the missing references once", async () => {
    const confirmed = await confirmWithBrokenFollowUp();
    expect(keysOwed(confirmed.remainder())).toBeGreaterThan(0);
    expect(keysOwed(confirmed.remainder())).toBe(150 - confirmed.references().length);

    // The remainder row is left to the confirm for 10 minutes, like the files it tries.
    await confirmed.retryAt(11);
    expect(confirmed.references()).toHaveLength(150);
    expect(new Set(confirmed.references().map((row) => row.attachmentRef)).size).toBe(150);
    expect(confirmed.remainder()).toMatchObject({ state: "archived" });
  });

  it("fr_024 a file no longer in the message stays owed: the row ends, with one alert, and is kept", async () => {
    const confirmed = await confirmWithBrokenFollowUp();
    system.changeMailMessage(owner(), letterMessageId(), (message) => { message.attachments = message.attachments.slice(0, 149); });

    await confirmed.retryAt(11);
    await confirmed.retryAt(30);
    expect(confirmed.remainder()).toMatchObject({ attachmentState: "retries_used_up" });
    expect(confirmed.remainder()?.state).not.toBe("archived");
    expect(keysOwed(confirmed.remainder())).toBe(1);
    await expect(alertReasonsFor(system, confirmed.remainder()?.id)).resolves.toEqual(["retries_used_up"]);
  });

  it("fr_024 an email deleted before the follow-up ends the remainder row as email_gone", async () => {
    const confirmed = await confirmWithBrokenFollowUp();
    const putBack = system.removeMailMessage(owner(), letterMessageId());
    try {
      await confirmed.retryAt(11);
      expect(confirmed.remainder()).toMatchObject({ attachmentState: "email_gone" });
      expect(keysOwed(confirmed.remainder())).toBeGreaterThan(0);
    } finally {
      putBack();
    }
  });
});

describe("TS-49 only as many files as fit", () => {
  it("fr_021 no remainder row when they fit, one when there is one more", async () => {
    // With 27 links and 6 topics the confirm set has room for 25 waiting rows.
    const exactly = await confirmEmail(25, { changes: mostLinks() });
    expect(exactly.remainder()).toBeUndefined();
    await startAgain();
    const oneMore = await confirmEmail(26, { changes: mostLinks() });
    expect(oneMore.remainder()).toBeDefined();
    expect(oneMore.references()).toHaveLength(26);
  });
});
