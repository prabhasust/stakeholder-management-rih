// F-025 T022 (TS-35; FR-026, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the relationship answer key is complete. Every FR-025 case
// has an entry, written before its item; each entry holds the parts its type needs ("Answer-key minimum" of tasks.md);
// every entry names its backend (SYS-006) and the expected result of the connector test that uses it (FR-026).
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/relationship-answer-key.json";
const SCHEMA_PATH = "specs/025-priority-relationship-status-and/contracts/relationship-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/relationship-generation-log.json";

type Part = "relationshipStatus" | "latestAssessmentId" | "historyIds" | "assessmentAccess" | "needsAttention" | "priorityOrder" | "mapPoints"
  | "heatCells" | "surfacesEmpty" | "canaryVisible" | "save" | "assessmentsAfter";
interface Expected {
  assessmentAccess?: boolean;
  surfacesEmpty?: string[];
  save?: { outcome: string; refusal?: string; field?: string; assessmentsAfter?: number };
  priorityOrder?: Array<{ configurationId: string; filter: Record<string, unknown>; stakeholderIds: string[] }>;
  mapPoints?: unknown[];
  heatCells?: Array<{ filter: Record<string, unknown>; colour: string }>;
  needsAttention?: Array<{ configurationId: string; items: unknown[] }>;
  [part: string]: unknown;
}
interface Entry { caseId: string; seededUser: string; backend: string; connectorTest?: string; expected: Expected }
interface Key {
  packVersion: string;
  assessmentCount: { total: number; placeholders: number; new: number };
  weightConfigurations: Array<{ configurationId: string; accepted: boolean }>;
  thresholdConfigurations: Array<{ configurationId: string; accepted: boolean }>;
  cooling: { stakeholderId: string; trend: Array<{ dateOffsetDays: number; relationshipStatus: string }> };
  entries: Entry[];
}

const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

/** The "Answer-key minimum" table of tasks.md: the cases, and the parts that must not be empty in at least one of the case's entries. */
const MINIMUM: Array<[string[], Part[]]> = [
  [["ASM-COOLING"], ["relationshipStatus", "latestAssessmentId", "historyIds", "assessmentAccess"]],
  [["ASM-ATRISK", "ASM-STALE-60", "ASM-STALE-61", "ASM-STALE-74", "ASM-DRAFT-ONLY", "ASM-NEVER"], ["needsAttention", "relationshipStatus", "assessmentAccess"]],
  [["ASM-TIE-A", "ASM-TIE-B", "ASM-SHARED-A", "ASM-SHARED-B"], ["priorityOrder", "mapPoints"]],
  [["ASM-HEAT-ALL", "ASM-HEAT-ONE", "ASM-ORG-HIDDEN"], ["heatCells", "surfacesEmpty"]],
  [["ASM-OWN-PRIMARY", "ASM-OWN-SECONDARY", "ASM-OWN-STEWARD", "ASM-OWN-NONE", "ASM-OWN-NOPROFILE", "ASM-OWN-LOST"], ["save", "historyIds"]],
  [["ASM-RESTRICTED", "ASM-CANARY"], ["surfacesEmpty", "canaryVisible"]],
  [["ASM-RETRY", "ASM-CONCURRENT"], ["save", "latestAssessmentId", "assessmentsAfter"]],
  [["ASM-ARCHIVED"], ["surfacesEmpty"]],
  [["ASM-HEAT-OVERFLOW"], ["heatCells"]],
  [["ASM-ROLES", "ASM-VOLUME"], ["priorityOrder"]],
];
const VALIDATION_INPUTS = [
  "ASM-INPUT-POWER-0", "ASM-INPUT-POWER-6", "ASM-INPUT-PROXIMITY-0", "ASM-INPUT-PROXIMITY-6", "ASM-INPUT-INTEREST-0", "ASM-INPUT-INTEREST-6",
  "ASM-INPUT-URGENCY-0", "ASM-INPUT-URGENCY-6", "ASM-INPUT-STATUS-OFF", "ASM-INPUT-SENTIMENT-OFF", "ASM-INPUT-STATUS-EMPTY", "ASM-INPUT-COMMENT-4001",
];
const REFUSED_SETTINGS = ["ASM-SETTING-WEIGHTS-ZERO", "ASM-SETTING-WEIGHTS-ELEVEN", "ASM-SETTING-WEIGHTS-MINUS-ONE", "ASM-SETTING-DAYS-ZERO"];
const ARCHIVED_SURFACES = ["relationship-priority", "relationship-map", "relationship-heat-map", "relationship-needs-attention"];

function isEmpty(entry: Entry, part: Part): boolean {
  const { expected } = entry;
  if (part === "assessmentsAfter") return expected.save?.assessmentsAfter === undefined;
  const value = expected[part];
  if (value === undefined || value === null) return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/** Every "<case> <part>" the minimum asks for and the key does not give in at least one entry of the case. */
function gapsOf(entries: readonly Entry[]): { gaps: string[]; checked: number } {
  const gaps: string[] = [];
  let checked = 0;
  for (const [caseIds, parts] of MINIMUM) {
    for (const caseId of caseIds) {
      const found = entries.filter((entry) => entry.caseId === caseId);
      if (found.length === 0) gaps.push(`${caseId} has no entry`);
      for (const part of parts) {
        checked += 1;
        if (found.length > 0 && found.every((entry) => isEmpty(entry, part))) gaps.push(`${caseId} ${part}`);
      }
    }
  }
  return { gaps, checked };
}

describe("TS-35 the relationship answer key (FR-026)", () => {
  it("syn_key_01 exists, carries the pack version and validates against its schema", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 5))).toBe(true);
    expect(key().packVersion).toBe(PACK_VERSION);
    expect(key().assessmentCount).toEqual({ total: 600, placeholders: 6, new: 594 });
  });

  it("fr_026 every case has the parts its type needs, and the holder and the non-holder both have an entry", () => {
    const { gaps, checked } = gapsOf(key().entries);
    expect(checked).toBeGreaterThan(30);
    expect(gaps).toEqual([]);
    for (const caseId of ["ASM-COOLING", "ASM-ATRISK"]) {
      const access = key().entries.filter((entry) => entry.caseId === caseId).map((entry) => entry.expected.assessmentAccess);
      expect(access, caseId).toEqual(expect.arrayContaining([true, false]));
    }
  });

  it("fr_026 ASM-COOLING has at least five trend points, oldest first, Strong then Steady then Cooling", () => {
    const { trend } = key().cooling;
    expect(trend.length).toBeGreaterThanOrEqual(5);
    expect(trend.map((point) => point.dateOffsetDays)).toEqual([...trend.map((point) => point.dateOffsetDays)].sort((first, second) => first - second));
    expect(trend[0].relationshipStatus).toBe("strong");
    expect(trend.at(-1)?.relationshipStatus).toBe("cooling");
  });

  it("fr_026 every validation input and every refused setting is saved as refused, naming the field or the reason", () => {
    for (const caseId of [...VALIDATION_INPUTS, ...REFUSED_SETTINGS]) {
      const entries = key().entries.filter((entry) => entry.caseId === caseId);
      expect(entries.length, caseId).toBeGreaterThan(0);
      for (const entry of entries) {
        expect(entry.expected.save?.outcome, caseId).toBe("refused");
        expect(entry.expected.save?.refusal, caseId).toBeTruthy();
        expect(entry.expected.save?.field, caseId).toBeTruthy();
      }
    }
  });

  it("fr_026 the priority order and the map cover each filter kind and each accepted weights configuration; the heat map each role and owner filter", () => {
    const order = key().entries.flatMap((entry) => (entry.expected.priorityOrder ?? []) as Array<{ configurationId: string; filter: Record<string, unknown> }>);
    for (const kind of ["owner", "role", "organisation", "relationshipStatus"]) expect(order.some((row) => kind in row.filter), kind).toBe(true);
    const accepted = key().weightConfigurations.filter((configuration) => configuration.accepted).map((configuration) => configuration.configurationId).sort();
    expect([...new Set(order.map((row) => row.configurationId))].sort()).toEqual(accepted);
    expect(accepted).toEqual(["default", "reversing"]);
    for (const caseId of ["ASM-VOLUME-OWNER", "ASM-VOLUME-ROLE", "ASM-VOLUME-ORG", "ASM-VOLUME-STATUS"]) {
      expect(key().entries.some((entry) => entry.caseId === caseId && (entry.expected.mapPoints ?? []).length > 0), `${caseId} map`).toBe(true);
    }
    const cells = key().entries.flatMap((entry) => (entry.expected.heatCells ?? []) as Array<{ filter: Record<string, unknown>; colour: string }>);
    expect(cells.some((cell) => "role" in cell.filter)).toBe(true);
    expect(cells.some((cell) => "owner" in cell.filter)).toBe(true);
    expect(new Set(cells.map((cell) => cell.colour)).size).toBe(5);
    expect(key().weightConfigurations).toHaveLength(5);
    expect(key().weightConfigurations.filter((configuration) => !configuration.accepted)).toHaveLength(3);
  });

  it("fr_026 the needs-attention list is given under the default thresholds and each accepted configuration, with a refused zero days", () => {
    const configurations = key().thresholdConfigurations;
    const accepted = configurations.filter((configuration) => configuration.accepted).map((configuration) => configuration.configurationId).sort();
    expect(accepted).toEqual(["cooling-added", "default", "thirty-days"]);
    expect(configurations.filter((configuration) => !configuration.accepted).map((configuration) => configuration.configurationId)).toEqual(["zero-days"]);
    const covered = new Set(key().entries.flatMap((entry) => (entry.expected.needsAttention ?? []).map((row: { configurationId: string }) => row.configurationId)));
    expect([...covered].sort()).toEqual(accepted);
  });

  it("fr_026 the whole-pack default list for the S&E Lead has more than the 4 cases (DEC-F025-10 option (a)), and ASM-ARCHIVED is on none of the lists", () => {
    const volume = key().entries.filter((entry) => entry.caseId === "ASM-VOLUME" && entry.expected.assessmentAccess === true);
    expect(volume.length).toBeGreaterThan(0);
    const lists = volume.map((entry) => (entry.expected.needsAttention as Array<{ configurationId: string; items: unknown[] }>).find((row) => row.configurationId === "default")!.items.length);
    expect(Math.max(...lists)).toBeGreaterThan(4);
    const archived = key().entries.filter((entry) => entry.caseId === "ASM-ARCHIVED");
    expect(archived.length).toBeGreaterThan(0);
    for (const entry of archived) expect(entry.expected.surfacesEmpty).toEqual(expect.arrayContaining(ARCHIVED_SURFACES));
  });

  it("fr_026 every entry names its backend, SYS-006, and the expected result of the connector test that uses it", () => {
    expect(key().entries.length).toBeGreaterThan(100);
    for (const entry of key().entries) {
      expect(entry.backend, `${entry.caseId} ${entry.seededUser}`).toBe("SYS-006");
      expect(entry.connectorTest?.length, `${entry.caseId} ${entry.seededUser}`).toBeGreaterThan(0);
    }
  });

  it("fr_026 the completeness check fails on a key with one needed part emptied", () => {
    const entries = structuredClone(key().entries);
    for (const entry of entries.filter((candidate) => candidate.caseId === "ASM-RETRY")) entry.expected.save = undefined;
    expect(gapsOf(entries).gaps).toEqual(["ASM-RETRY save", "ASM-RETRY assessmentsAfter"]);
  });

  it("syn_key_06 the key was written before the items", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    const step = (name: string) => log?.entries.find((entry) => entry.step === name);
    expect(step("relationship-answer-key")?.order).toBeLessThan(step("relationship-items")!.order);
    expect(step("relationship-answer-key")?.sha256).toBe(createHash("sha256").update(readFileSync(KEY_PATH)).digest("hex"));
  });
});
