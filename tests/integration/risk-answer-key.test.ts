// T014 (TS-34; FR-027, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the risk answer key is complete. Every FR-026 case has an
// entry, each entry holds the parts its type needs, and the key was written before the items.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/risk-answer-key.json";
const SCHEMA_PATH = "specs/023-risk-and-escalation-register/contracts/risk-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/risk-generation-log.json";

type Part = "register" | "matrix" | "page" | "outcomes" | "events" | "ratings";
interface Entry {
  caseId: string; seededUser: string;
  register: Array<{ filter: Record<string, unknown> }>; matrix: Array<{ configurationId: string }>;
  page: { riskId?: string; found?: boolean }; outcomes: unknown[]; events: unknown[]; ratings?: unknown[];
}
interface Key { packVersion: string; matrixConfigurations: Array<{ configurationId: string; accepted: boolean }>; entries: Entry[] }

const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

const numbered = (item: number, count: number) => Array.from({ length: count }, (_, index) => `RSK-${item}-${index + 1}`);
const RECORD_PARTS: Part[] = ["register", "page", "outcomes", "ratings"];
/** The "Answer-key minimum" table of tasks.md: the cases, and the parts that must not be empty. */
const MINIMUM: Array<[string[], Part[]]> = [
  [numbered(1, 5), ["register", "matrix"]],
  [numbered(2, 25), ["register", "matrix", "page", "outcomes", "ratings"]],
  [["RSK-ESC-ELT", "RSK-ESC-BOARD", "RSK-ESC-RECENT"], ["register", "matrix", "page", "outcomes", "events", "ratings"]],
  [["RSK-READY", "RSK-CLEARED", "RSK-TWICE"], [...RECORD_PARTS, "events"]],
  [["RSK-CLOSED", "RSK-SOFTDEL", "RSK-ARCHIVED", "RSK-RETIRED-CAT", "RSK-OWNER-CHANGED"], RECORD_PARTS],
  [["RSK-OWN-ENGAGER", "RSK-OWN-RELOWNER", "RSK-OWN-SELEAD", "RSK-OWN-STEWARD"], ["page", "outcomes", "ratings"]],
  [["RSK-CANARY"], ["register", "matrix", "page", "ratings"]],
  [numbered(5, 3), ["outcomes", "events"]],
  [numbered(6, 5), ["register", "page", "outcomes"]],
  [[...numbered(7, 4), ...numbered(8, 7)], ["outcomes"]],
  [["RSK-HOME"], ["matrix"]],
];

function isEmpty(entry: Entry, part: Part): boolean {
  if (part === "page") return entry.page?.riskId === undefined || entry.page.found === undefined;
  return (entry[part]?.length ?? 0) === 0;
}

/** Every "<case> <user> <part>" the minimum asks for and the key does not give. */
function gapsOf(entries: readonly Entry[]): { gaps: string[]; checked: number } {
  const gaps: string[] = [];
  let checked = 0;
  for (const [caseIds, parts] of MINIMUM) {
    for (const caseId of caseIds) {
      const found = entries.filter((entry) => entry.caseId === caseId);
      if (found.length === 0) gaps.push(`${caseId} has no entry`);
      for (const entry of found) {
        for (const part of parts) {
          checked += 1;
          if (isEmpty(entry, part)) gaps.push(`${caseId} ${entry.seededUser} ${part}`);
        }
      }
    }
  }
  return { gaps, checked };
}

describe("T014 the risk answer key (FR-027)", () => {
  it("syn_key_01 exists, carries the pack version and validates against its schema", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 5))).toBe(true);
    expect(key().packVersion).toBe(PACK_VERSION);
  });

  it("fr_027 every case has the parts its type needs", () => {
    const { gaps, checked } = gapsOf(key().entries);
    expect(checked).toBeGreaterThan(200);
    expect(gaps).toEqual([]);
  });

  it("sc_011 the Home card has an entry for every seeded user", () => {
    const seeded = readJsonIfThere<{ seededHubUsers: Array<{ hubUserId: string }> }>("data/synthetic/generated/seeded-hub-users.json")!.seededHubUsers;
    const asked = key().entries.filter((entry) => entry.caseId === "RSK-HOME").map((entry) => entry.seededUser);
    expect(asked.sort()).toEqual(seeded.map((user) => user.hubUserId).sort());
  });

  it("fr_027 the completeness check fails on a key with one needed part emptied", () => {
    const entries = structuredClone(key().entries);
    const target = entries.find((entry) => entry.caseId === "RSK-READY")!;
    target.events = [];
    expect(gapsOf(entries).gaps).toEqual([`RSK-READY ${target.seededUser} events`]);
  });

  it("fr_027 the register covers every filter kind and the matrix every accepted configuration", () => {
    const filters = key().entries.flatMap((entry) => entry.register.map((row) => row.filter));
    for (const kind of ["owner", "status", "escalated", "level", "category", "band", "role", "q", "likelihood", "consequence"]) {
      expect(filters.some((filter) => kind in filter), kind).toBe(true);
    }
    const covered = new Set(key().entries.flatMap((entry) => entry.matrix.map((row) => row.configurationId)));
    const accepted = key().matrixConfigurations.filter((configuration) => configuration.accepted).map((configuration) => configuration.configurationId);
    expect(accepted).toHaveLength(4);
    expect([...covered].sort()).toEqual(accepted.sort());
  });

  it("syn_key_06 the key was written before the items", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    const step = (name: string) => log?.entries.find((entry) => entry.step === name);
    expect(step("risk-answer-key")?.order).toBeLessThan(step("risk-items")!.order);
    expect(step("risk-answer-key")?.sha256).toBe(createHash("sha256").update(readFileSync(KEY_PATH)).digest("hex"));
  });
});
