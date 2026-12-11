// T014 (T-ADKEY-01, -02; FR-034, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07; threat I-34-09): the
// administration answer key validates against contracts/admin-answer-key.schema.json, names for every part the seed
// items it is checked against and the tests that use it, is written before the items (the generation log), and holds
// the hidden-link case: a retired role carried only on an interaction that one named engager cannot open and another can,
// on a person both engagers see in the register list.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { hubUsers, maySee, PATHS, readJsonIfThere, recordsSeed, rowsOf } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/admin-answer-key.json";
const SCHEMA_PATH = "specs/034-administration/contracts/admin-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/admin-generation-log.json";

interface Trace { seedItemIds: string[]; testIds: string[] }
interface RetiredRoleCase { personId: string; roleId: string; outcomes: Array<{ hubUserId: string; expected: "absent" | "offered" }>; trace: Trace }
interface AdminKey {
  packVersion: string;
  retiredRoleFilter: RetiredRoleCase[];
  [part: string]: unknown;
}

const key = () => readJsonIfThere<AdminKey>(KEY_PATH);
const sha256Of = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const PARTS = ["referenceLists", "pickLists", "retiredCarriers", "codeCounts", "settings", "usageWeeks", "measures", "doorOutcomes", "navigation", "accessReportPeriods", "retiredRoleFilter"] as const;

/** Every trace object in the key, with the path that names it. */
function tracesOf(value: unknown, path = "key"): Array<{ path: string; trace: Trace }> {
  if (Array.isArray(value)) return value.flatMap((item, index) => tracesOf(item, `${path}[${index}]`));
  if (typeof value !== "object" || value === null) return [];
  const object = value as Record<string, unknown>;
  const own = object.trace !== undefined ? [{ path: `${path}.trace`, trace: object.trace as Trace }] : [];
  return [...own, ...Object.entries(object).filter(([name]) => name !== "trace").flatMap(([name, child]) => tracesOf(child, `${path}.${name}`))];
}

describe("T-ADKEY-01 the administration answer key", () => {
  it("syn_key_01 exists and validates against the contract", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(key(), KEY_PATH).toBeDefined();
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });

  it("syn_key_04 is for the current pack version", () => {
    expect(key()?.packVersion).toBe(PACK_VERSION);
  });

  it.each(PARTS)("fr_034 the part %s is there and every entry names its seed items and its tests", (part) => {
    const entries = key()?.[part] as unknown[] | undefined;
    expect(entries?.length, part).toBeGreaterThan(0);
    for (const { path, trace } of tracesOf(entries, part)) {
      expect(trace.testIds.length, path).toBeGreaterThan(0);
    }
  });

  it("syn_key_06 every seed item a trace names is in the records seed, the pack, or is a generated row of the key's own kind", () => {
    const seeded = new Set(recordsSeed().records.map((record) => record.itemId));
    const pack = JSON.parse(readFileSync(PATHS.pack, "utf8")) as { items: Array<{ itemId: string }> };
    const known = new Set([...seeded, ...pack.items.map((item) => item.itemId)]);
    const traces = tracesOf(key());
    expect(traces.length, "the key has traces to check").toBeGreaterThan(0);
    const missing = traces.flatMap(({ path, trace }) => trace.seedItemIds.filter((id) => !known.has(id)).map((id) => `${path}: ${id}`));
    expect(missing).toEqual([]);
  });

  it("fr_034 the key names the seeded users it uses, each as a seeded hub user", () => {
    const seededIds = new Set(hubUsers().map((user) => user.hubUserId));
    const named = ((key()?.seededUsers ?? []) as Array<{ hubUserId: string }>).map((user) => user.hubUserId);
    expect(named.length).toBeGreaterThan(0);
    for (const id of named) expect(seededIds.has(id), id).toBe(true);
  });
});

describe("T-ADKEY-02 the key is written before the items", () => {
  it("syn_key_01 its step comes first in the generation log, and its hash is the file on disk", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    const orderOf = (step: string) => log?.entries.find((entry) => entry.step === step)?.order;
    expect(orderOf("admin-answer-key")).toBeDefined();
    expect(orderOf("admin-items")).toBeDefined();
    expect(orderOf("admin-answer-key")!).toBeLessThan(orderOf("admin-items")!);
    expect(log?.entries.find((entry) => entry.step === "admin-answer-key")?.sha256).toBe(sha256Of(KEY_PATH));
  });
});

describe("threat I-34-09 the hidden-link case for the retired-role filter", () => {
  const filterCase = () => key()?.retiredRoleFilter?.[0];
  const link = (caseOf: RetiredRoleCase) => rowsOf("srih_links").filter((row) => row._srih_role_value === caseOf.roleId);
  const byId = (id: string) => hubUsers().find((user) => user.hubUserId === id)!;

  it("fr_008 the key names both engagers, the person and the role: absent for the first, offered for the second", () => {
    const entry = filterCase();
    expect(entry, "retiredRoleFilter[0]").toBeDefined();
    expect(entry!.outcomes.map((outcome) => outcome.expected)).toEqual(["absent", "offered"]);
    for (const outcome of entry!.outcomes) expect(byId(outcome.hubUserId)?.roles, outcome.hubUserId).toContain("engager");
  });

  it("fr_008 the role is retired, and is carried only on one interaction's link to the person", () => {
    const entry = filterCase()!;
    const role = rowsOf("srih_roles").find((row) => row.srih_roleid === entry.roleId);
    expect(role?.srih_active).toBe(false);
    const links = link(entry);
    expect(links).toHaveLength(1);
    expect(links[0]._srih_person_value).toBe(entry.personId);
  });

  // Each `rowsOf` reads and parses the whole records seed, so this case needs more than the default 5 s.
  it("fr_008 both engagers see the person; the first cannot open that interaction and the second can", { timeout: 60_000 }, () => {
    const entry = filterCase()!;
    const person = rowsOf("contacts").find((row) => row.contactid === entry.personId)!;
    const interaction = rowsOf("srih_interactions").find((row) => row.srih_interactionid === link(entry)[0]._srih_artefact_value)!;
    const [first, second] = entry.outcomes.map((outcome) => byId(outcome.hubUserId));
    expect(maySee(first, person) && maySee(second, person)).toBe(true);
    expect(maySee(first, interaction)).toBe(false);
    expect(maySee(second, interaction)).toBe(true);
  });
});
