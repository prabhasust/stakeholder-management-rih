// What the F-029 tests read from the answer key and the sys-018 seed (the 20 CON-18 items), and the contract check for a
// reply. Expected values come from the key (data/synthetic/answer-key/assistant-answer-key.json), never from what the route
// returns (SYN-KEY-04). Only tests read the key.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { INTERFACE_CONTRACT_PATH } from "../../mocks/assistant-client/client";
import { assistantKey, partTextsOf, questionById, sourceKeyOf } from "./assistant-key";
import { compileOpenApiSchema, type OpenApiDocument, type Validator } from "./contract-validator";
import { TEST_USERS, type TestUserKey } from "./interface-users";

export type KeyReplyClass = "general" | "sensitive" | "general-personal" | "opinion" | "restricted" | "none";

/** One expected result of the key, with the CON-18 fields of data-model section 9.4. */
export interface InterfaceExpectation {
  outcome: string;
  partIds?: string[];
  sourceItemIds?: string[];
  replyDataClass?: KeyReplyClass;
  interfaceOutcome?: string;
  refusals?: Record<string, number>;
  faults?: Record<string, string>;
}

export interface Con18SeedItem {
  questionId: string;
  question: string;
  askedBy: TestUserKey;
  assistantQuestionId: string;
  con18Kind: string;
}

interface KeyWithCon18 { entries: Array<{ seedItemId: string; connectorTests: Array<{ testId: string; expectedByUser: Record<string, InterfaceExpectation> }> }>; nameCheckSeeds: { hiddenPerson: { contactId: string; fullName: string }; inventedName: string; questions: { hiddenPerson: string; invented: string } } }

let items: Con18SeedItem[] | undefined;

/** The 20 items of the sys-018 question set, as the seed on disk holds them. */
export function con18Items(): Con18SeedItem[] {
  items ??= (JSON.parse(readFileSync("data/synthetic/seeds/sys-018.json", "utf8")) as { questionSet: Con18SeedItem[] }).questionSet;
  return items;
}

/** What the key says one user gets for one CON-18 item (or a permission-pack question) in one CON-18 test. */
export function con18Expected(itemId: string, testId: string, user: TestUserKey): InterfaceExpectation {
  const entry = (assistantKey() as unknown as KeyWithCon18).entries.find((candidate) => candidate.seedItemId === itemId);
  const expected = entry?.connectorTests.find((test) => test.testId === testId)?.expectedByUser[TEST_USERS[user]];
  if (!expected) throw new Error(`The answer key has no ${testId} result for ${itemId} and ${user}.`);
  return expected;
}

/**
 * What the key says the reply holds for one CON-18 item and user: the outcome, the answer text (the agreed parts, joined by a
 * blank line) and the cited sources as `table:recordId` or `document:driveId:itemId`. The key names each item by its CON-18 id,
 * and its parts and sources by the assistant question the item is drawn from.
 */
export function expectedInterfaceReply(item: Con18SeedItem, testId: string, user: TestUserKey) {
  const expected = con18Expected(item.questionId, testId, user);
  if (expected.outcome !== "answered") return { outcome: expected.outcome, answerText: undefined, sourceKeys: [] as string[] };
  const question = questionById(item.assistantQuestionId);
  const allSources = question.answerParts.flatMap((part) => part.sources);
  const sourceKeys = [...new Set(expected.sourceItemIds ?? [])].map((itemId) => sourceKeyOf(allSources.find((source) => source.itemId === itemId)!)).sort();
  return { outcome: expected.outcome, answerText: partTextsOf(item.assistantQuestionId, expected.partIds ?? []).join("\n\n"), sourceKeys };
}

export function nameCheckSeeds(): KeyWithCon18["nameCheckSeeds"] {
  return (assistantKey() as unknown as KeyWithCon18).nameCheckSeeds;
}

/** The fixed text the contract lists for each non-answer outcome, read from the contract file itself. */
export function contractDocument(): OpenApiDocument {
  return parse(readFileSync(INTERFACE_CONTRACT_PATH, "utf8")) as OpenApiDocument;
}

const validators = new Map<string, Validator>();

/** The reasons a body is not a valid schema of the interface contract; empty when it is. Undeclared properties are refused. */
export function interfaceContractProblems(schemaName: "InterfaceReply" | "OperationList" | "Problem", body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    validate = compileOpenApiSchema(contractDocument(), schemaName);
    validators.set(schemaName, validate);
  }
  return validate(body) ? [] : [JSON.stringify(validate.errors)];
}

/** What an IMSG text must be for each outcome (data-model section 3): F-028's pane words, and the one new text. */
export const ASK_IN_HUB_TEXT = "This answer can only be shown in the hub. Open the hub and ask your question there.";

/** A count that must not be zero: a sweep that ran no case proves nothing (constitution P10, ruling 2). */
export function requireCases(count: number, label: string): void {
  if (count === 0) throw new Error(`${label} ran no case: the answer key or the seed gave none.`);
}
