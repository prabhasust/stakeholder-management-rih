// Readers for the F-037 data tests: the two seeds, the pack items of the four new kinds, the answer key and its
// generation log (FR-024 to FR-027). Tests read the committed files, so they fail until the generator writes them.
import { existsSync, readFileSync } from "node:fs";

export const FEEDS_SEED_PATH = "data/synthetic/seeds/sys-013.json";
export const PORTAL_SEED_PATH = "data/synthetic/seeds/sys-023.json";
export const PACK_PATH = "data/synthetic/generated/pack.json";
export const ANSWER_KEY_PATH = "data/synthetic/answer-key/public-sources-answer-key.json";
export const GENERATION_LOG_PATH = "data/synthetic/generated/public-sources-generation-log.json";
export const SEEDED_USERS_PATH = "data/synthetic/generated/seeded-hub-users.json";
export const CAST_PLAN_PATH = "data/synthetic/persons/cast-plan.json";

export const FEEDS_VIEWER = "MOCK-FEEDS-SERVICE-PERSONA";
export const PORTAL_VIEWER = "MOCK-PORTAL-SERVICE-PERSONA";

/** The four pack kinds F-037 adds (ADR-F037-04). */
export const PUBLIC_SOURCE_KINDS = ["directory-change", "policy-item", "consultation", "submission"] as const;

export interface SeedRecord {
  itemId: string;
  dateOffset: number;
  rebasingRuleId: string;
  scope: string;
  sensitivity: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  simulatedMarking: boolean;
  sentiment: null;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}

export interface PublicSeed {
  marker: string;
  packId: string;
  packVersion: string;
  seedName: string;
  targetSysId: string;
  targetConId: string;
  records: SeedRecord[];
}

export interface PackedItem {
  itemId: string;
  kind: string;
  dateOffsetDays: number;
  seedTargets: string[];
  permittedViewers: string[];
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
}

export interface AnswerKeyEntry {
  itemId: string;
  seededBackends: string[];
  expectedConnectorResults: Array<{ test: string; expected: string }>;
}

export interface AnswerKeyFile { marker: string; packVersion: string; entries: AnswerKeyEntry[] }

export interface GenerationLog { packVersion: string; entries: Array<{ step: string; order: number; sha256: string }> }

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export const feedsSeed = (): PublicSeed => readJson<PublicSeed>(FEEDS_SEED_PATH);
export const portalSeed = (): PublicSeed => readJson<PublicSeed>(PORTAL_SEED_PATH);

/** The pack items of the four F-037 kinds; empty when the generator has not built them yet. */
export function publicSourcePackItems(): PackedItem[] {
  const items = readJson<{ items: Array<PackedItem> }>(PACK_PATH).items;
  return items.filter((item) => (PUBLIC_SOURCE_KINDS as readonly string[]).includes(item.kind));
}

/** Every pack item, for the identifier-range check. */
export function allPackItems(): PackedItem[] {
  return readJson<{ items: PackedItem[] }>(PACK_PATH).items;
}

/** The answer key file, or `undefined` when the generator has not written it. */
export function answerKey(): AnswerKeyFile | undefined {
  return existsSync(ANSWER_KEY_PATH) ? readJson<AnswerKeyFile>(ANSWER_KEY_PATH) : undefined;
}

export function generationLog(): GenerationLog | undefined {
  return existsSync(GENERATION_LOG_PATH) ? readJson<GenerationLog>(GENERATION_LOG_PATH) : undefined;
}

export const isFaultFixture = (record: SeedRecord): boolean => record.itemId.startsWith("FAULT-");

/** The first seeded hub user whose persona is data steward and who holds the Network scope (DEC-F037-17). */
export function dataStewardId(): string {
  const users = readJson<{ seededHubUsers: Array<{ hubUserId: string; personaKey: string; scopes: string[] }> }>(SEEDED_USERS_PATH).seededHubUsers;
  return users.find((user) => user.personaKey === "data-steward" && user.scopes.includes("network"))!.hubUserId;
}

/** How many government people the cast plan holds. */
export function governmentCastPeople(): Array<{ personId: string }> {
  return readJson<Array<{ personId: string; personKind: string }>>(CAST_PLAN_PATH).filter((person) => person.personKind === "government");
}
