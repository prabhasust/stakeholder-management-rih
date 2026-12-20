// Reads the committed SaaS seed (data/synthetic/seeds/sys-017.json) and sorts its items by kind, for the F-041 tests.
import { readFileSync } from "node:fs";

export interface SaasSeedItem {
  itemId: string;
  scope: string;
  sensitivity: string;
  dataClass?: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  mockSeedForm: Record<string, unknown>;
  realInterfaceForm: Record<string, unknown>;
}

export interface SaasSeed {
  marker: string;
  packId: string;
  packVersion: string;
  seedName: string;
  targetSysId: string;
  targetConId: string;
  records: SaasSeedItem[];
}

export const SAAS_SEED_PATH = "data/synthetic/seeds/sys-017.json";

export function saasSeed(): SaasSeed {
  return JSON.parse(readFileSync(SAAS_SEED_PATH, "utf8")) as SaasSeed;
}

export function packVersion(): string {
  return (JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string }).packVersion;
}

export const isFault = (item: SaasSeedItem): boolean => typeof item.mockSeedForm.faultFixtureId === "string";
export const isEvent = (item: SaasSeedItem): boolean => item.itemId.startsWith("SAAS-EVT-");
export const isPlant = (item: SaasSeedItem): boolean => item.itemId.startsWith("PLANT-FILTER-");

export const seedRecords = (seed = saasSeed()): SaasSeedItem[] => seed.records.filter((item) => !isFault(item) && !isEvent(item) && !isPlant(item));
export const seedEvents = (seed = saasSeed()): SaasSeedItem[] => seed.records.filter((item) => isEvent(item) && !isFault(item));
export const seedPlants = (seed = saasSeed()): SaasSeedItem[] => seed.records.filter(isPlant);
export const seedFaults = (seed = saasSeed()): SaasSeedItem[] => seed.records.filter(isFault);
