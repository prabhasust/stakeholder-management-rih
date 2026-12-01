// Shared readers for the F-005 records tests: the generated pack and the records seed (SYS-006).
import { readFileSync } from "node:fs";

export interface SeedRecord {
  itemId: string;
  scope: string;
  sensitivity: "general" | "sensitive" | "restricted";
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: Record<string, unknown>;
  rebasingRuleId: string;
  simulatedMarking: boolean;
  dataClass?: string;
}

export interface RecordsSeed {
  seedName: string;
  marker: string;
  packId: string;
  packVersion: string;
  targetSysId: string;
  targetConId: string;
  records: SeedRecord[];
}

export interface PackHubRecord {
  table: string;
  entitySet: string;
  accessPlant?: boolean;
}

export interface PackItemWithHubRecord {
  itemId: string;
  kind: string;
  hubRecord?: PackHubRecord;
  [key: string]: unknown;
}

export interface GeneratedPack {
  packId: string;
  packVersion: string;
  items: PackItemWithHubRecord[];
}

/** The nine hub-record kinds FR-036 names, by Web API entity set. */
export const HUB_KIND_ENTITY_SETS = [
  "accounts", "contacts", "srih_interactions", "srih_links", "srih_commitments",
  "srih_issues", "srih_positions", "srih_risks", "srih_assessments",
] as const;

export const SCOPES = ["network", "retail-facing"] as const;
export const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;

export function loadPack(): GeneratedPack {
  return JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as GeneratedPack;
}

export function loadRecordsSeed(): RecordsSeed {
  return JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as RecordsSeed;
}

export function isFaultFixture(record: { itemId: string }): boolean {
  return record.itemId.startsWith("FAULT-SYS006-");
}

/** The Web API entity set a seed row belongs to. */
export function entitySetOf(record: SeedRecord): string {
  return record.mockSeedForm["@srih.entitySet"] as string;
}

export function countBy<T>(items: readonly T[], key: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) counts[key(item)] = (counts[key(item)] ?? 0) + 1;
  return counts;
}
