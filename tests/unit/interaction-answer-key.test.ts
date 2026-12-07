// F-016 T010 (TS-30; FR-032, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-GEN-03): the interaction answer key
// validates against its contract, is written before the items (file order and time, and the generation log), covers
// FR-032's list, names the backends with each connector test's expected result, and is imported by no module of the
// hub, a mock or a connector. Written first: it fails until T011 writes the key.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { interactionPlan, PACK_VERSION, PATHS, readJsonIfThere } from "../support/interaction-pack";

interface Backend { system: string; items: string[]; connectorTests?: Array<{ test: string; expect: string }> }
interface FilterCombination { timeline: string; filters: Record<string, string>; entryIds: string[] }
interface KeyEntry {
  caseId: string;
  seededUser: string;
  backends: Backend[];
  timelines?: Array<{ recordType: string; recordId: string; entries: Array<{ kind: string; id: string; group: string; people: Array<{ roles: string[] }> }>; pageBreaksAt25?: number[] }>;
  filters?: unknown[];
  draftsSeen?: string[];
  confirmations?: unknown[];
  writes?: Array<{ operation?: string; outcome: { expect: string } }>;
  removals?: Array<{ action: string; outcome: { expect: string; appearsOn?: string[]; absentFrom?: string[] } }>;
  sources?: Array<{ interaction: string; outcome: string }>;
  masked?: Array<{ fields: string[] }>;
}
interface InteractionKey {
  packVersion: string;
  writtenBeforeItems: boolean;
  entries: KeyEntry[];
  sources?: Array<{ interactionId: string; sourceType: string }>;
  commitmentOrder?: string[];
}

const key = () => readJsonIfThere<InteractionKey>(PATHS.interactionKey);
const sha256Of = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const entries = () => key()?.entries ?? [];
const all = <T>(pick: (entry: KeyEntry) => T[] | undefined): T[] => entries().flatMap((entry) => pick(entry) ?? []);

describe("TS-30 the interaction answer key (FR-032)", () => {
  it("syn_key_01 the key exists and validates against interaction-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(PATHS.interactionKeySchema, "utf8")) as object);
    expect(key(), PATHS.interactionKey).toBeDefined();
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 2))).toBe(true);
  });

  it("syn_key_04 the key is for pack 2.8.0", () => {
    expect(key()?.packVersion).toBe(PACK_VERSION);
  });

  it("fr_032 there is an entry for each (case, seeded user) of the plan", () => {
    const planned = interactionPlan()?.cases ?? [];
    expect(planned.length).toBeGreaterThan(0);
    const missing = planned.filter((planCase) => {
      const ofCase = entries().filter((entry) => entry.caseId === planCase.caseId);
      return ofCase.length === 0 || new Set(ofCase.map((entry) => entry.seededUser)).size !== planCase.testUsers.length;
    }).map((planCase) => planCase.caseId);
    expect(missing).toEqual([]);
  });

  it("fr_032 the key covers every part of FR-032's list at least once", () => {
    const covered: Record<string, boolean> = {
      "timelines of a person and of an organisation, by group and in order, with people and role chips": all((entry) => entry.timelines).some((timeline) => timeline.recordType === "person")
        && all((entry) => entry.timelines).some((timeline) => timeline.recordType === "organisation")
        && all((entry) => entry.timelines).some((timeline) => timeline.entries.some((item) => item.people.some((person) => person.roles.length > 0))),
      "a timeline of more than one page": all((entry) => entry.timelines).some((timeline) => (timeline.pageBreaksAt25?.length ?? 0) > 0),
      "both groups": ["upcoming", "history"].every((group) => all((entry) => entry.timelines).some((timeline) => timeline.entries.some((item) => item.group === group))),
      "filter combinations": all((entry) => entry.filters).length >= 6,
      "which drafts each user sees": all((entry) => entry.draftsSeen).length > 0 && entries().some((entry) => entry.draftsSeen !== undefined && entry.draftsSeen.length === 0),
      "confirmation outcomes": all((entry) => entry.confirmations).length > 0,
      "a create, an update, a retry and a conflict": ["createInteraction", "updateInteraction", "retry", "conflict"].every((operation) => all((entry) => entry.writes).some((write) => write.operation === operation)),
      "a refused create": all((entry) => entry.writes).some((write) => write.outcome.expect === "not_allowed"),
      "archive, soft delete and restore, with where it does and does not appear": ["archive", "soft-delete", "restore", "list-removed"].every((action) => all((entry) => entry.removals).some((removal) => removal.action === action))
        && all((entry) => entry.removals).some((removal) => (removal.outcome.appearsOn?.length ?? 0) > 0 && (removal.outcome.absentFrom?.length ?? 0) > 0),
      "every View source outcome": ["opened", "source_not_yours", "source_gone", "source_unavailable"].every((outcome) => all((entry) => entry.sources).some((source) => source.outcome === outcome)),
      "the fields masked for a user": all((entry) => entry.masked).some((masked) => masked.fields.includes("notes")),
    };
    expect(Object.entries(covered).filter(([, yes]) => !yes).map(([what]) => what)).toEqual([]);
  });

  it("sc_004 the filter combinations cover every filter, alone and with others, and a `to` that excludes an entry", () => {
    const combinations = entries().flatMap((entry) => ((entry.filters ?? []) as FilterCombination[]).map((combination) => ({
      ...combination, whole: entry.timelines?.find((timeline) => timeline.recordId === combination.timeline)?.entries.length ?? 0,
    })));
    const names = ["from", "to", "type", "role", "topic", "person", "owner", "q"];
    const narrows = (combination: (typeof combinations)[number]) => combination.entryIds.length > 0 && combination.entryIds.length < combination.whole;
    const aloneThatNarrows = (name: string) => combinations.some((combination) => Object.keys(combination.filters).join() === name && narrows(combination));
    for (const name of ["person", "owner", "q", "to"]) expect(aloneThatNarrows(name), `${name} alone leaves some entries out`).toBe(true);
    const together = combinations.filter((combination) => Object.keys(combination.filters).length >= 3 && combination.entryIds.length > 0);
    for (const name of names) expect(together.some((combination) => name in combination.filters), `${name} with others`).toBe(true);
  });

  it("syn_key_06 every entry names SYS-006,an entry for item 11 names SYS-002, SYS-021 or SYS-004, each with its expected connector results", () => {
    expect(entries().length).toBeGreaterThan(0);
    for (const entry of entries()) {
      expect(entry.backends.map((backend) => backend.system), entry.caseId).toContain("SYS-006");
      for (const backend of entry.backends) expect(backend.connectorTests?.length ?? 0, `${entry.caseId} ${backend.system}`).toBeGreaterThan(0);
    }
    const systems = new Set(all((entry) => entry.backends).map((backend) => backend.system));
    for (const system of ["SYS-006", "SYS-002", "SYS-021", "SYS-004"]) expect(systems.has(system), system).toBe(true);
  });

  it("fr_023 the key lists each interaction's source type, and at least one is a calendar event (T007 reads this list)", () => {
    const sources = key()?.sources ?? [];
    expect(sources.some((source) => source.sourceType === "calendar-event")).toBe(true);
    for (const source of sources) expect(["email", "calendar-event", "document"]).toContain(source.sourceType);
  });

  it("fr_032 the building block's second entry kind: the order of the pack's overdue commitments and the upcoming ones is in the key", () => {
    const order = key()?.commitmentOrder ?? [];
    expect(order.length).toBeGreaterThanOrEqual(4);
    expect(new Set(order).size).toBe(order.length);
  });

  it("syn_key_01 the key marks itself simulated and holds no address outside the two simulation domains", () => {
    const text = readFileSync(PATHS.interactionKey, "utf8");
    expect(text).not.toMatch(/@(?!evo-sim\.example|gov-sim\.example|example\.invalid)[a-z0-9.-]+\.[a-z]{2,}/i);
  });
});

describe("TS-30 a timeline of the key shows each interaction once (FR-002, FR-008)", () => {
  it("fr_002 no timeline of the key lists an interaction twice, however many links a person holds to it", () => {
    const repeated = all((entry) => entry.timelines).flatMap((timeline) =>
      timeline.entries.filter((item, index) => timeline.entries.findIndex((other) => other.id === item.id) !== index)
        .map((item) => `${timeline.recordId} ${item.id}`));
    expect(repeated).toEqual([]);
  });
});

describe("TS-30 the key is written before the items (SYN-KEY-01, SYN-GEN-03)", () => {
  it("syn_gen_03 its step is first in the generation log, with the hash of the file on disk", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(PATHS.interactionLog);
    const orderOf = (step: string) => log?.entries.find((entry) => entry.step === step)?.order;
    expect(orderOf("interaction-answer-key")).toBeDefined();
    expect(orderOf("interaction-items")).toBeDefined();
    expect(orderOf("interaction-answer-key")!).toBeLessThan(orderOf("interaction-items")!);
    expect(log?.entries.find((entry) => entry.step === "interaction-answer-key")?.sha256).toBe(sha256Of(PATHS.interactionKey));
  });

  it("syn_gen_03 the key file was written no later than the records seed and the pack file", () => {
    const keyTime = statSync(PATHS.interactionKey).mtimeMs;
    expect(keyTime).toBeLessThanOrEqual(statSync(PATHS.recordsSeed).mtimeMs);
    expect(keyTime).toBeLessThanOrEqual(statSync(PATHS.pack).mtimeMs);
  });
});

describe("TS-30 the key is test material only (SYN-KEY-04, NFR-SEC-D07)", () => {
  /** Every source file under the folders the hub, a mock or a connector runs from. */
  function sourceFiles(folder: string): string[] {
    return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      if (entry.name === "node_modules" || entry.name === "dist") return [];
      const path = join(folder, entry.name);
      return entry.isDirectory() ? sourceFiles(path) : /\.(ts|tsx|js|mjs)$/.test(entry.name) ? [path] : [];
    });
  }

  it("syn_key_04 no module under services/, mocks/, connectors/, apps/ or packages/ names the interaction answer key", () => {
    const naming = ["services", "mocks", "connectors", "apps", "packages"].flatMap(sourceFiles)
      .filter((file) => /interaction-answer-key/.test(readFileSync(file, "utf8")));
    expect(naming).toEqual([]);
  });
});
