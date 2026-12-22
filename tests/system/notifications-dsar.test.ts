// F-032 T075 (T-LIST-11; FR-047, NFR-PRV-05, NFR-PRV-06; Story 6 scenario 11): what a request to find, correct or export a person's data needs
// from notifications, and what the notice says.
//   Notice (DC-11, NFR-PRV-06): every environment profile's privacy notice says the hub keeps the notifications and the choices.
//   Procedure (DC-10, NFR-PRV-05): the hub has no find, correct and export procedure yet (docs/roadmap.md names a carrier as proposed, and
//   OI-F035-04 lists F-035's tables for it the same way). What this feature can make true now is the part the procedure will rely on: both
//   tables name the person's column as a party column of data class general-personal, so a procedure can find a person's rows by that column
//   alone, and the person's own door returns them (find) and the choices door changes them (correct).
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { raiseReminder, resetJobWorld, startJobWorld } from "../support/notification-job-world";

vi.setConfig({ testTimeout: 120_000 });

const PROFILE_FOLDER = "tests/fixtures/environment-profiles";
const NOTICE_SENTENCE = "The hub also keeps the notifications it sends you and the choices you make about how you get them.";

describe("T-LIST-11 the notice says notifications and choices are kept", () => {
  it("nfr_prv_06 every environment profile's privacy notice holds the sentence", () => {
    const profiles = readdirSync(PROFILE_FOLDER).filter((name) => name.endsWith(".json"));
    const withNotice = profiles.filter((name) => (JSON.parse(readFileSync(`${PROFILE_FOLDER}/${name}`, "utf8")) as { shell?: { privacyNotice?: { value?: string } } }).shell?.privacyNotice?.value !== undefined);
    expect(withNotice.length, "the profiles that carry a notice").toBeGreaterThanOrEqual(8);
    for (const name of withNotice) {
      const notice = (JSON.parse(readFileSync(`${PROFILE_FOLDER}/${name}`, "utf8")) as { shell: { privacyNotice: { value: string } } }).shell.privacyNotice.value;
      expect(notice, name).toContain(NOTICE_SENTENCE);
      // F-035's paragraph is still there, so the new sentence is an addition and nothing is replaced.
      expect(notice, name).toContain("Nobody else can.");
    }
  });
});

describe("T-LIST-11 both tables can be found by the person's column", () => {
  const SCHEMAS: Array<[string, string, string]> = [
    ["srih_notification", "packages/canonical-model/schemas/notification.schema.json", "recipient"],
    ["srih_notificationchoice", "packages/canonical-model/schemas/notification-choice.schema.json", "user"],
  ];

  it.each(SCHEMAS)("nfr_prv_05 %s names its person column as a party column of data class general-personal", (table, path, column) => {
    const schema = JSON.parse(readFileSync(path, "utf8")) as { "x-table": string; "x-party-columns": string[]; properties: Record<string, { "x-data-class": string }> };
    expect(schema["x-table"]).toBe(table);
    expect(schema["x-party-columns"]).toContain(column);
    expect(schema.properties[column]["x-data-class"]).toBe("general-personal");
  });

  it("nfr_prv_05 the privacy assessment lists both tables for the procedure, and the open item for the missing procedure is named", () => {
    const assessment = readFileSync("specs/032-notifications/privacy-assessment.md", "utf8");
    expect(assessment).toContain("srih_notification");
    expect(assessment).toContain("srih_notificationchoice");
    expect(readFileSync("docs/roadmap.md", "utf8")).toContain("Carrier for find, correct and export a person's records");
  });
});

describe("T-LIST-11 find and correct through the person's own doors", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startJobWorld(); await resetJobWorld(system); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("nfr_prv_05 the person finds their own notification, and a correction to a choice is read back; nobody else's rows come with it", async () => {
    const raised = await raiseReminder(system);
    const token = await system.tokenFor(raised.recipient);
    const found = await callBackend(system, token, "GET", "/api/v1/notifications?pageSize=100");
    expect(found.body.items.map((item: { notificationId: string }) => item.notificationId)).toContain(raised.id);

    // Correct: a choice is changed through the person's own door and read back as theirs.
    const saved = await callBackend(system, token, "PUT", "/api/v1/me/notification-choices", {
      body: { choices: [{ kind: "commitment-reminder", teams: false }] }, headers: { "idempotency-key": randomUUID() },
    });
    expect(saved.status, saved.text).toBe(200);
    const choices = await callBackend(system, token, "GET", "/api/v1/me/notification-choices");
    expect(choices.body.choices[0]).toEqual({ kind: "commitment-reminder", teams: false, source: "own" });
    // Find: the rows the person's column holds are the person's alone.
    const rows = system.records.readRows("srih_notificationchoices");
    expect(rows.every((row) => String(row.srih_user).toLowerCase() === raised.recipient.toLowerCase())).toBe(true);
    const others = (await callBackend(system, await system.tokenFor(Object.keys(system.recordsMock.run.tokens).find((id) => /^[0-9a-f-]{36}$/.test(id) && id !== raised.recipient)!), "GET", "/api/v1/me/notification-choices"));
    expect(others.body.choices.every((choice: { source: string }) => choice.source !== "own")).toBe(true);
  });
});
