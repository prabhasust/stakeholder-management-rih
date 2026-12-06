// Reads F-019's assistant answer key and assistant seed for tests (FR-030). Expected values come from the key, never
// from what the hub or the mock returns. Only tests read the key (SYN-KEY-04, T-KEY-03).
import { readFileSync } from "node:fs";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";

const KEY_PATH = "data/synthetic/answer-key/assistant-answer-key.json";
const SEED_PATH = "data/synthetic/seeds/sys-009.json";

/** The four fixed test users (DEC-F019-02) and the two A-13 users (TF1 items 2 and 4). */
export const U1 = "0e5a1000-0000-5000-8000-ac15e6d010c5";
export const U2 = "0e5a1000-0000-5000-8000-1c38d549135e";
export const U3 = "0e5a1000-0000-5000-8000-c47f46ebfaf4";
export const U4 = "0e5a1000-0000-5000-8000-3e7f5db32526";
export const U5 = "0e5a1000-0000-5000-8000-c6f83a031727";
export const U6 = "0e5a1000-0000-5000-8000-4a5479298150";

export interface ExpectedResult { outcome: string; partIds?: string[]; sourceItemIds?: string[] }
interface KeyEntry { seedItemId: string; connectorTests: Array<{ testId: string; expectedByUser: Record<string, ExpectedResult> }> }

let key: { packVersion: string; entries: KeyEntry[] } | undefined;
let seed: { packVersion: string; questionSet: AssistantQuestion[] } | undefined;

export function assistantKey(): { packVersion: string; entries: KeyEntry[] } {
  key ??= JSON.parse(readFileSync(KEY_PATH, "utf8")) as { packVersion: string; entries: KeyEntry[] };
  return key;
}

export function assistantSeedQuestions(): AssistantQuestion[] {
  seed ??= JSON.parse(readFileSync(SEED_PATH, "utf8")) as { packVersion: string; questionSet: AssistantQuestion[] };
  return seed.questionSet;
}

export function questionById(questionId: string): AssistantQuestion {
  const question = assistantSeedQuestions().find((candidate) => candidate.questionId === questionId);
  if (!question) throw new Error(`The assistant seed has no question ${questionId}.`);
  return question;
}

/** What the key says one user gets for one question in one test. */
export function expectedFor(questionId: string, testId: string, hubUserId: string): ExpectedResult {
  const entry = assistantKey().entries.find((candidate) => candidate.seedItemId === questionId);
  const expected = entry?.connectorTests.find((test) => test.testId === testId)?.expectedByUser[hubUserId];
  if (!expected) throw new Error(`The answer key has no ${testId} result for ${questionId} and ${hubUserId}.`);
  return expected;
}

type SeedSource = AssistantQuestion["answerParts"][number]["sources"][number];

/** A seed source as the reply names it: `table:recordId` or `document:driveId:itemId`. */
export function sourceKeyOf(source: SeedSource): string {
  return source.backend === "SYS-006" ? `${source.table}:${source.recordId}` : `document:${source.driveId}:${source.itemIdInStore}`;
}

/** The same key from a reply source. */
export function replySourceKeyOf(source: Record<string, string>): string {
  return source.kind === "record" ? `${source.table}:${source.recordId}` : `document:${source.driveId}:${source.itemId}`;
}

/** The seed sources the key names, by their seed item ids, each once. */
function seedSourcesOf(question: AssistantQuestion, itemIds: readonly string[]): SeedSource[] {
  const all = question.answerParts.flatMap((part) => part.sources);
  return [...new Map(itemIds.map((itemId) => [itemId, all.find((source) => source.itemId === itemId) as SeedSource])).values()];
}

/** What the key says the reply holds: outcome, text (parts joined by a blank line) and the sources' keys. */
export function expectedReply(question: AssistantQuestion, testId: string, hubUserId: string) {
  const expected = expectedFor(question.questionId, testId, hubUserId);
  if (expected.outcome !== "answered") return { outcome: expected.outcome, answerText: undefined, sourceKeys: [] as string[] };
  return {
    outcome: expected.outcome,
    answerText: partTextsOf(question.questionId, expected.partIds ?? []).join("\n\n"),
    sourceKeys: seedSourcesOf(question, expected.sourceItemIds ?? []).map(sourceKeyOf).sort(),
  };
}

/** A reply body in the same terms as `expectedReply`. */
export function actualReply(body: Record<string, unknown>) {
  const sources = (body.sources as Array<Record<string, string>> | undefined) ?? [];
  return { outcome: body.outcome, answerText: body.answerText, sourceKeys: sources.map(replySourceKeyOf).sort() };
}

/** The text of the named parts, in order, as the seed holds them. */
export function partTextsOf(questionId: string, partIds: readonly string[]): string[] {
  const parts = questionById(questionId).answerParts;
  return partIds.map((partId) => {
    const part = parts.find((candidate) => candidate.partId === partId);
    if (!part) throw new Error(`${questionId} has no part ${partId}.`);
    return part.text;
  });
}
