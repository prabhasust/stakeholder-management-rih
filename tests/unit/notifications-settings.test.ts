// T015 (FR-013, FR-016, NFR-MNT-01; CR-F032-07): the new notification settings of data-model section 6 are in F-034's
// catalogue with their defaults, are checked against notification-settings.schema.json, refuse bad values, and fail
// closed when the stored text cannot be read. A value changed through the admin door is used on the next read.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, usersWithRole } from "../support/admin-doors";
import {
  readCountReadLimit, readListRetentionDays, readReminderTimes, readRingFencedScopes, readWording,
} from "../../packages/access-model/setting-validators";
import { checkedSettingValue, definitionOf, readStoredSetting } from "../../packages/settings-catalogue";
import { NOTIFICATION_KINDS } from "../../packages/notification-rules/kinds";
import { wordingSettingKey } from "../../packages/notification-rules/wording";

const SCHEMA_FILE = "specs/032-notifications/contracts/notification-settings.schema.json";
const schema = JSON.parse(readFileSync(SCHEMA_FILE, "utf8")) as Record<string, unknown>;
const ajv = new Ajv2020({ strict: false });
ajv.addSchema(schema);
const matches = (def: string, value: unknown): boolean => ajv.validate({ $ref: `${String(schema.$id)}#/$defs/${def}` }, value) as boolean;

const REMINDER_TIMES = "notification.reminderTimes";
const RING_FENCED = "notification.ringFencedScopes";
const RETENTION = "notification.listRetentionDays";
const COUNT_LIMIT = "notification.countReadLimit";
const wordingKeys = NOTIFICATION_KINDS.map(wordingSettingKey);
const ALL_KEYS = [REMINDER_TIMES, RING_FENCED, RETENTION, COUNT_LIMIT, ...wordingKeys];

const sendable = (key: string, value: unknown): boolean => checkedSettingValue(definitionOf(key)!, value).ok;

describe("T015 the settings exist with the data-model section 6 defaults", () => {
  it("defines every key, owned by F-032, changeable here, with a key F-034's pattern accepts", () => {
    expect(wordingKeys).toHaveLength(6);
    for (const key of ALL_KEYS) {
      expect(key, key).toMatch(/^[a-z][a-zA-Z0-9.]{0,99}$/);
      expect(definitionOf(key), key).toMatchObject({ ownedBy: "F-032", change: "here" });
    }
  });

  it("holds the defaults of data-model section 6, each valid against the schema", () => {
    expect(JSON.parse(String(definitionOf(REMINDER_TIMES)!.fsDefault))).toEqual({ dueInDays: "09:00", dueTomorrow: "09:00", dueToday: "09:00", overdue: "09:00" });
    expect(JSON.parse(String(definitionOf(RING_FENCED)!.fsDefault))).toEqual(["retail-facing"]);
    expect(definitionOf(RETENTION)!.fsDefault).toBe(30);
    expect(definitionOf(COUNT_LIMIT)!.fsDefault).toBe(200);
    for (const key of wordingKeys) expect(definitionOf(key)!.fsDefault, key).toBe("{whatHappened} {recordKind} {date}");
    expect(matches("reminderTimes", JSON.parse(String(definitionOf(REMINDER_TIMES)!.fsDefault)))).toBe(true);
    expect(matches("ringFencedScopes", JSON.parse(String(definitionOf(RING_FENCED)!.fsDefault)))).toBe(true);
    expect(matches("listRetentionDays", 30) && matches("countReadLimit", 200)).toBe(true);
    for (const key of wordingKeys) expect(matches("wording", definitionOf(key)!.fsDefault), key).toBe(true);
  });
});

describe("T015 bad values are refused and good ones accepted, the same as the schema says", () => {
  it("reminder times", () => {
    const good = { dueInDays: "09:00", dueTomorrow: "08:30", dueToday: "07:00", overdue: "23:59" };
    expect(sendable(REMINDER_TIMES, JSON.stringify(good))).toBe(true);
    for (const bad of [{ ...good, overdue: "24:00" }, { ...good, dueToday: "9:00" }, { dueInDays: "09:00" }, { ...good, extra: "09:00" }, []]) {
      expect(matches("reminderTimes", bad)).toBe(false);
      expect(sendable(REMINDER_TIMES, JSON.stringify(bad)), JSON.stringify(bad)).toBe(false);
    }
    expect(sendable(REMINDER_TIMES, "not json")).toBe(false);
  });

  it("ring-fenced scopes", () => {
    expect(sendable(RING_FENCED, JSON.stringify(["retail-facing", "network"]))).toBe(true);
    expect(sendable(RING_FENCED, "[]")).toBe(true);
    const twentyOne = Array.from({ length: 21 }, (_, index) => `scope-${index}`);
    for (const bad of [["Retail"], ["a", "a"], ["1scope"], twentyOne, "retail-facing", [3]]) {
      expect(matches("ringFencedScopes", bad)).toBe(false);
      expect(sendable(RING_FENCED, JSON.stringify(bad)), JSON.stringify(bad)).toBe(false);
    }
  });

  it("wording takes only placeholders", () => {
    const key = wordingKeys[0];
    expect(sendable(key, "{title} {date}")).toBe(true);
    for (const bad of ["Dear {title}", "{unknown}", "{title}{date}", "x".repeat(201)]) expect(sendable(key, bad), bad).toBe(false);
  });

  it("retention takes 1 to 90 and the count limit 1 to 200", () => {
    for (const [value, ok] of [[1, true], [90, true], [0, false], [91, false]] as const) expect(sendable(RETENTION, value), String(value)).toBe(ok);
    for (const [value, ok] of [[1, true], [200, true], [0, false], [201, false]] as const) expect(sendable(COUNT_LIMIT, value), String(value)).toBe(ok);
  });

  it("what is accepted reads back the same from its stored text", () => {
    const checked = checkedSettingValue(definitionOf(RETENTION)!, 45);
    expect(checked.ok && readStoredSetting(definitionOf(RETENTION)!, checked.text)).toEqual({ ok: true, value: 45 });
  });
});

describe("T015 an unreadable stored value fails closed", () => {
  it("reminder times: unreadable gives no reminder; no row yet gives the default", () => {
    expect(readReminderTimes(undefined)).toEqual({ dueInDays: "09:00", dueTomorrow: "09:00", dueToday: "09:00", overdue: "09:00" });
    expect(readReminderTimes(JSON.stringify({ dueInDays: "07:15", dueTomorrow: "08:00", dueToday: "09:00", overdue: "10:00" }))?.dueInDays).toBe("07:15");
    for (const unreadable of [null, "", "{", JSON.stringify({ dueInDays: "99:99" })]) expect(readReminderTimes(unreadable), String(unreadable)).toBeNull();
  });

  it("ring-fenced scopes: unreadable treats every scope as ring-fenced (null); no row yet gives the default", () => {
    expect(readRingFencedScopes(undefined)).toEqual(["retail-facing"]);
    expect(readRingFencedScopes('["network"]')).toEqual(["network"]);
    for (const unreadable of [null, "", "[1]", "{}"]) expect(readRingFencedScopes(unreadable), String(unreadable)).toBeNull();
  });

  it("wording: unreadable gives the built-in wording", () => {
    const builtIn = "{whatHappened} {recordKind} {date}";
    expect(readWording(undefined)).toBe(builtIn);
    expect(readWording("{title}")).toBe("{title}");
    for (const unreadable of [null, "", "Dear {title}"]) expect(readWording(unreadable), String(unreadable)).toBe(builtIn);
  });

  it("retention and count limit: unreadable gives 1; no row yet gives the default", () => {
    expect([readListRetentionDays(undefined), readCountReadLimit(undefined)]).toEqual([30, 200]);
    expect([readListRetentionDays("45"), readCountReadLimit("150")]).toEqual([45, 150]);
    for (const unreadable of [null, "", "abc", "0", "91"]) expect(readListRetentionDays(unreadable), String(unreadable)).toBe(1);
    for (const unreadable of [null, "", "abc", "0", "201"]) expect(readCountReadLimit(unreadable), String(unreadable)).toBe(1);
  });
});

// A change through the administrator's door (F-034's `changeSetting`) is used on the next read, with no release.
describe("T015 a change through the admin door takes effect on the next read", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  const administrator = () => usersWithRole("hub_administrator")[0];
  const shown = async (key: string) => {
    const reply = await adminDoors.listAdminSettings(system, await system.tokenFor(administrator()));
    return (reply.body.settings as Array<{ key: string; state: string; value?: unknown; version?: string }>).find((setting) => setting.key === key)!;
  };

  it("the retention setting is listed, 91 is refused with 400, and a change to 45 is read back", async () => {
    const token = await system.tokenFor(administrator());
    const before = await shown(RETENTION);
    expect(before, "listed").toBeDefined();
    const refused = await adminDoors.changeAdminSetting(system, token, RETENTION, 91, { version: before.version ?? "new" });
    expect(refused.status).toBe(400);
    const changed = await adminDoors.changeAdminSetting(system, token, RETENTION, 45, { version: before.version ?? "new" });
    expect(changed.status, changed.text).toBe(200);
    expect((await shown(RETENTION)).value).toBe(45);
  });
});
