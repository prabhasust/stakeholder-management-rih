// How a confirm's writes are cut into change sets of at most 60, so that every kept file gets its waiting row or has its
// key on the remainder row (TS-49 unit part; data-model §9, §9.2; FR-016, FR-021). No store: the function is pure.
import { describe, expect, it } from "vitest";
import type { ChangeSetWrite } from "../../connectors/record-store/port";
import { confirmChangeSets, type KeptFile } from "../../services/bff/src/capture/confirm-writes";

const CONFIRMED_AT = new Date("2026-12-09T01:00:00.000Z");
const TEN_MINUTES_LATER = "2026-12-09T01:10:00.000Z";

const write = (id: string): ChangeSetWrite => ({ action: "create", table: "link", id, fields: {} });
/** One interaction, its links and its topics, as F-016's builder would give them. */
const interactionWrites = (links: number, topics: number) =>
  Array.from({ length: 1 + links + topics }, (_, index) => write(`write-${index}`));
const files = (count: number): KeptFile[] => Array.from({ length: count }, (_, index) => ({
  key: index.toString(16).padStart(16, "0"), attachmentRef: `attachment-${index}`, name: `file-${index}.txt`,
}));

function changeSets(fileCount: number, options: { links?: number; topics?: number; rate?: boolean } = {}) {
  return confirmChangeSets(
    {
      interactionWrites: interactionWrites(options.links ?? 27, options.topics ?? 10),
      itemUpdate: write("item"),
      waiting: {
        itemId: "11111111-1111-4111-8111-111111111111", interactionId: "22222222-2222-4222-8222-222222222222",
        messageRef: "synthetic-message", user: "synthetic-user", scope: "network", sensitivity: "general", confirmedAt: CONFIRMED_AT,
      },
    },
    options.rate ? { id: "rate", version: 'W/"1"' } : undefined,
    files(fileCount),
  );
}

type Sets = ReturnType<typeof changeSets>;
const referencesOf = (sets: Sets) => [
  ...sets.confirm.filter((entry) => entry.action === "create" && entry.table === "waiting-attachment" && entry.fields.attachmentRef !== ""),
  ...sets.followUps.flatMap((followUp) => followUp.references),
] as Array<Extract<ChangeSetWrite, { action: "create" }>>;
const remainderOf = (sets: Sets) => sets.confirm.find((entry) => entry.action === "create" && entry.fields.attachmentRef === "") as
  Extract<ChangeSetWrite, { action: "create" }> | undefined;
/** Each follow-up set also holds the one change to the remainder row. */
const sizesOf = (sets: Sets) => [sets.confirm.length, ...sets.followUps.map((followUp) => followUp.references.length + 1)];

describe("TS-49 the largest confirm", () => {
  it("fr_021 an email: 60, 60, 60, 60, 54, with 20 references in the confirm set", () => {
    const sets = changeSets(250);
    expect(sizesOf(sets)).toEqual([60, 60, 60, 60, 54]);
    expect(referencesOf({ ...sets, followUps: [] })).toHaveLength(20);
  });

  it("fr_021 with a rate record: 60, 60, 60, 60, 55", () => {
    expect(sizesOf(changeSets(250, { rate: true }))).toEqual([60, 60, 60, 60, 55]);
  });

  it("fr_021 every file has one reference with its own id", () => {
    const references = referencesOf(changeSets(250));
    expect(references.map((reference) => reference.fields.attachmentRef)).toEqual(files(250).map((file) => file.attachmentRef));
    expect(new Set(references.map((reference) => reference.id)).size).toBe(250);
  });

  it("fr_021 the remainder row names the keys with no reference yet, and each follow-up leaves fewer", () => {
    const sets = changeSets(250);
    const keys = files(250).map((file) => file.key).join("");
    expect(remainderOf(sets)?.fields.pendingFileKeys).toBe(keys.slice(20 * 16));
    expect(sets.followUps.map((followUp) => followUp.keysLeft.length / 16)).toEqual([171, 112, 53, 0]);
  });
});

describe("TS-49 the edge of one change set", () => {
  // 1 interaction, 2 links and the item leave room for 56 references.
  const small = { links: 2, topics: 0 };

  it("fr_021 exactly as many files as fit leaves no remainder row", () => {
    const sets = changeSets(56, small);
    expect(sets.confirm).toHaveLength(60);
    expect(sets.followUps).toEqual([]);
    expect(remainderOf(sets)).toBeUndefined();
  });

  it("fr_021 one more leaves one remainder row and one follow-up", () => {
    const sets = changeSets(57, small);
    expect(sets.confirm).toHaveLength(60);
    expect(remainderOf(sets)).toBeDefined();
    expect(sizesOf(sets)).toEqual([60, 3]);
  });

  it("fr_021 no kept file writes no waiting row", () => {
    expect(changeSets(0, small).confirm).toHaveLength(4);
  });
});

describe("data-model §9 what a waiting row holds", () => {
  it("fr_024 the first ten wait ten minutes for the confirm's own attempts; the rest are due at once", () => {
    const due = referencesOf(changeSets(12, { links: 2, topics: 0 })).map((reference) => reference.fields.nextAttemptAt);
    expect(due.slice(0, 10)).toEqual(Array(10).fill(TEN_MINUTES_LATER));
    expect(due.slice(10)).toEqual(Array(2).fill(CONFIRMED_AT.toISOString()));
  });

  it("fr_023 a reference names the file and the document id it will have, and no content", () => {
    const [reference] = referencesOf(changeSets(1, { links: 2, topics: 0 }));
    expect(reference.fields).toEqual({
      user: "synthetic-user", interaction: "22222222-2222-4222-8222-222222222222", messageRef: "synthetic-message",
      attachmentRef: "attachment-0", attachmentName: "file-0.txt", hubDocumentId: reference.id, attachmentState: "waiting",
      attempts: 0, countedFailures: 0, nextAttemptAt: TEN_MINUTES_LATER, delayAlerted: false, labelAlerted: false,
      scope: "network", sensitivity: "general",
    });
  });
});
