// F-032 test support: reads the Teams seed (sys-003), the pack and the seeded hub users, and compiles the seed's profile
// schema, so every Teams seed test takes its expected values from the files and never from a literal (SYN-SEED-05).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import type { ValidateFunction } from "ajv/dist/2020";

const PROFILE_PATH = "specs/032-notifications/contracts/teams-seed.schema.json";
const F003_BASE_PATH = "specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json";

export interface TeamsSeedRecord {
  itemId: string;
  scope: string;
  sensitivity: string;
  dataClass: string;
  responsiblePersonId: string;
  permittedViewers: string[];
  dateOffset: number;
  realInterfaceForm: Record<string, unknown>;
  mockSeedForm: {
    itemKind: "activity-notification" | "meeting" | "plant" | "fault-fixture";
    contentType: number;
    recipient: string | null;
    notificationKind?: string;
    matchesPackRecord?: string;
    meeting?: { host: string; transcript: string };
    fault?: "duplicate" | "malformed";
  };
  rebasingRuleId: string;
  simulatedMarking: boolean;
}

export interface TeamsSeed {
  marker: string;
  packId: string;
  packVersion: string;
  seedName: string;
  targetSysId: string;
  targetConId: string;
  records: TeamsSeedRecord[];
}

export interface PackFile {
  packId: string;
  packVersion: string;
  items: Array<{ itemId: string; kind: string; scope: string; sensitivity: string; responsiblePersonId?: string; seedTargets: string[] }>;
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export const readTeamsSeed = (): TeamsSeed => readJson<TeamsSeed>("data/synthetic/seeds/sys-003.json");
export const readPack = (): PackFile => readJson<PackFile>("data/synthetic/generated/pack.json");

/** The hub user ids of the seeded hub users file. A notification names one of these, never a mock persona. */
export function seededHubUserIds(): Set<string> {
  const file = readJson<{ seededHubUsers: Array<{ hubUserId: string }> }>("data/synthetic/generated/seeded-hub-users.json");
  return new Set(file.seededHubUsers.map((user) => user.hubUserId));
}

/**
 * The CON-04 plants F-032 added, read from plants.json (1 today: ACCESS-F032-001). The earlier CON-04 plant (ACCESS-007) is as the base
 * holds it and is not a Teams seed item, so it is not asked here.
 */
export function con04Plants(): Array<{ plantId: string; itemId: string; visibleTo: string; hiddenFrom: string }> {
  const plants = readJson<{ accessPlants: Array<{ plantId: string; itemId: string; targetConId: string; visibleTo: string; hiddenFrom: string }> }>("data/synthetic/generated/plants.json");
  return plants.accessPlants.filter((plant) => plant.targetConId === "CON-04" && plant.plantId.startsWith("ACCESS-F032-"));
}

/**
 * The seed's profile schema, compiled with F-003's mock-seed schema beside it. The profile names F-003's schema by a file
 * path; Ajv finds it by its id, so the in-memory copy says that (the same step as tests/contract/notifications-contracts.test.ts).
 */
export function compileTeamsSeedSchema(): ValidateFunction {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  const { $id: _id, ...base } = readJson<Record<string, unknown>>(F003_BASE_PATH);
  ajv.addSchema(base, "srih:contracts/mock-seed.schema.json");
  const profileText = readFileSync(PROFILE_PATH, "utf8").replaceAll("../../003-synthetic-data-pack-and/contracts/mock-seed.schema.json", "mock-seed.schema.json");
  return ajv.compile(JSON.parse(profileText) as Record<string, unknown>);
}

/** A fault fixture is listed by its `FAULT-` id; the profile gives its mock seed form no fixture-id field. */
export const isTeamsFixture = (record: { itemId: string }): boolean => record.itemId.startsWith("FAULT-");
