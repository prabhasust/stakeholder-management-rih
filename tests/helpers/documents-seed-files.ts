// Test helpers for F-007: read the documents seed, the records seed and the generated pack as committed files.
import { readFileSync } from "node:fs";

export const FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";

export interface DocumentsSeedItem {
  itemId: string;
  kind: "document";
  parentRecordId: string;
  parentTable: string;
  scope: string;
  sensitivity: "general" | "sensitive" | "restricted";
  dataClass: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  driveId: string;
  folderPath: string;
  graphItemId: string;
  fileName: string;
  documentType: string;
  sensitivityLabelId: string;
  dateOffset: number;
  plant?: { kind: "access-plant" | "canary" | "injection-trap"; id: string };
  mockSeedForm: { title: string; body: string; simulatedFooter: string };
  realInterfaceForm: { title: string; body: string; simulatedFooter: string };
}

export interface SeedFile<T> {
  packVersion: string;
  marker: string;
  records: T[];
}

export function readSeed<T = Record<string, unknown>>(seedName: string): SeedFile<T> {
  return JSON.parse(readFileSync(`data/synthetic/seeds/${seedName}.json`, "utf8")) as SeedFile<T>;
}

const isFixture = (record: { mockSeedForm?: Record<string, unknown> }): boolean => typeof record.mockSeedForm?.faultFixtureId === "string";

/** The document items of sys-004, without its two fault fixtures. */
export function documentItems(): DocumentsSeedItem[] {
  return readSeed<DocumentsSeedItem & { mockSeedForm: Record<string, unknown> }>("sys-004").records.filter((record) => !isFixture(record));
}

export function faultFixtures(seedName = "sys-004"): Array<Record<string, unknown>> {
  return readSeed<{ mockSeedForm: Record<string, unknown> }>(seedName).records.filter(isFixture);
}

export function packConfigVersion(): string {
  return (JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string }).packVersion;
}

export function generatedPack(): { packVersion: string; items: Array<{ itemId: string; kind: string; scope: string; sensitivity: string }> } {
  return JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8"));
}

export function plantsFile(): {
  accessPlants: Array<{ itemId: string; targetConId: string; visibleTo: string; hiddenFrom: string }>;
  injectionTraps: Array<{ itemId: string; trapId: string }>;
} {
  return JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8"));
}
