// Shared readers for F-022's pack tests (T020): the generated records seed, F-022's own rows in it, the plan, the answer key
// and the seeded users. Counts are taken from the seed the hub and the mocks load, not from the generator's layout.
import { readFileSync } from "node:fs";
import { loadMessageLibraryPlan, type MessageLibraryPlan } from "../../data/synthetic/message-library-layout";
import type { MessageLibraryAnswerKey } from "../../data/synthetic/message-library-answer-key";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { entitySetOf, loadRecordsSeed, type SeedRecord } from "./records-fixtures";

export const KEY_PATH = "data/synthetic/answer-key/message-library-answer-key.json";
export const LOG_PATH = "data/synthetic/generated/message-library-generation-log.json";
export const REVIEW_PATH = "data/synthetic/answer-key/message-library-review.json";
export const SCHEMA_PATH = "specs/022-issues-positions-and-message/contracts/message-library-answer-key.schema.json";
/** F-022's rows are numbered from 60001 (message-library-layout.ts). */
const FIRST_ROW = 60001;

export const plan = (): MessageLibraryPlan => loadMessageLibraryPlan();
export const key = (): MessageLibraryAnswerKey => JSON.parse(readFileSync(KEY_PATH, "utf8")) as MessageLibraryAnswerKey;
export const users = () => seededUsers();

const rowNumberOf = (record: SeedRecord): number => Number(String(Object.entries(record.mockSeedForm).find(([column]) => /^srih_\w+id$|^(accountid|contactid)$/.test(column))?.[1] ?? "").slice(-12));

/**
 * F-022's rows of one table in the records seed. F-031's rows (item ids `PACK-DQ-…`) are numbered on from the highest row of each table, so
 * they fall inside F-022's number range; they are left out by their item id, which is how F-031 names them.
 */
export function f022Rows(entitySet: string): SeedRecord[] {
  return loadRecordsSeed().records.filter((record) => entitySetOf(record) === entitySet && rowNumberOf(record) >= FIRST_ROW && rowNumberOf(record) < 70000
    && !record.itemId.startsWith("PACK-DQ-"));
}

/**
 * F-030's briefing rows (`PACK-XXX-3nnnn`, numbered from 30001). They hold a position awaiting approval and a position with two open versions on
 * purpose (the briefing cases of FS-POS), which F-022's "exactly one awaits approval" rule (RS-24) does not cover: that rule is about F-022's own cases.
 */
const isBriefingRow = (record: SeedRecord): boolean => /^PACK-[A-Z]+-3\d{4}$/.test(record.itemId);

/** Every row of one table in the records seed, earlier features' included but not F-030's briefing rows. */
export const allRows = (entitySet: string): SeedRecord[] => loadRecordsSeed().records.filter((record) => entitySetOf(record) === entitySet && !isBriefingRow(record));

export const idOfRow = (record: SeedRecord, column: string): string => String(record.mockSeedForm[column]);
export const text = (record: SeedRecord, column: string): string => String(record.mockSeedForm[column] ?? "");
