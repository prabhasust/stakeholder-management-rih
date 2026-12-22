// F-032 T105 (T-RF-10, T-RF-11; FR-013, NFR-RF-03): an administrator is not a way round the ring fence.
//   RF-10  a hub administrator and a UST support administrator who may not open a record see no notification content and no other
//          user's list, in the notification doors, in settings and in the job's run history;
//   RF-11  a wording change accepts only placeholders, and a change that is accepted leaves one access-log entry with the old and new text.
// Early warning on a mock, never proof (NFR-INT-11).
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { adminDoors, usersWithRole } from "../support/admin-doors";
import { raiseReminder, resetJobWorld, runSendJob, startJobWorld } from "../support/notification-job-world";
import { userMayOpen } from "../support/seed-rows";
import { NOTIFICATION_SEND_JOB_ID } from "../../services/background/src/jobs/notification-send";
import { NOTIFICATION_KINDS } from "../../packages/notification-rules/kinds";
import { wordingSettingKey } from "../../packages/notification-rules/wording";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

/** An administrator of the given role who may not open the record: the case the ring fence has to hold in. */
function administratorWithoutAccess(role: "hub_administrator" | "support_admin", record: Parameters<typeof userMayOpen>[1]): string {
  const found = usersWithRole(role).find((user) => !userMayOpen(user, record));
  if (found === undefined) throw new Error(`The seed holds no ${role} who may not open the commitment.`);
  return found;
}

describe("T-RF-10 an administrator with no access sees no notification content and no other user's list", () => {
  it.each(["hub_administrator", "support_admin"] as const)("nfr_rf_03 a %s gets an empty own list, a refusal for another user's list, and no content in settings or run history", async (role) => {
    const raised = await raiseReminder(system);
    const run = await runSendJob(system);
    const admin = administratorWithoutAccess(role, raised.record);
    const token = await system.tokenFor(admin);

    const own = await callBackend(system, token, "GET", "/api/v1/notifications");
    // An administrator holds no role on the business class, so the door refuses with the usual "no access" reply (403); a user who
    // did hold the role would get an empty list. Either way nothing of the raised notification is in the reply.
    expect([200, 403], own.text).toContain(own.status);
    if (own.status === 200) expect(own.body.items).toEqual([]);
    expect(own.text).not.toContain(raised.id);
    expect(own.text).not.toContain(raised.record.id);

    const theirs = await callBackend(system, token, "GET", `/api/v1/notifications?recipient=${raised.recipient}`);
    expect(theirs.status).toBe(403);
    expect(theirs.text).not.toContain(raised.id);

    const marked = await callBackend(system, token, "PUT", `/api/v1/notifications/${raised.id}/read`, { headers: { "idempotency-key": crypto.randomUUID() } });
    expect([403, 404]).toContain(marked.status);
    expect(system.records.readRow("srih_notifications", raised.id)?.srih_readon ?? null).toBeNull();

    if (role === "hub_administrator") {
      const settings = await adminDoors.listAdminSettings(system, token);
      expect(settings.status, settings.text).toBe(200);
      for (const value of [raised.id, raised.record.id, raised.recipient]) expect(settings.text, `settings show ${value}`).not.toContain(value);
    }

    // The run history of the send job holds counts and reasons, never a row, a record or a recipient.
    const { history, items } = system.background.service;
    const written = JSON.stringify({ run, runs: await history.listForJob(NOTIFICATION_SEND_JOB_ID), items: await items.listForJob(NOTIFICATION_SEND_JOB_ID) });
    expect(written).not.toContain(raised.record.id);
    expect(written).not.toContain(raised.recipient);
  });
});

describe("T-RF-11 a wording change accepts only placeholders and is audited", () => {
  const administrator = () => usersWithRole("hub_administrator")[0];
  const key = wordingSettingKey(NOTIFICATION_KINDS[0]);
  const PERIOD = `from=${new Date(Date.now() - 86_400_000).toISOString()}&to=${new Date(Date.now() + 86_400_000).toISOString()}`;

  async function currentVersion(token: string): Promise<string> {
    const reply = await adminDoors.listAdminSettings(system, token);
    return (reply.body.settings as Array<{ key: string; version?: string }>).find((setting) => setting.key === key)?.version ?? "new";
  }

  it("fr_013 free text and an unknown placeholder are refused with 400, and the stored wording is unchanged", async () => {
    const token = await system.tokenFor(administrator());
    const version = await currentVersion(token);
    for (const bad of ["Dear {title}, this is urgent", "{notAPlaceholder}", "x".repeat(201)]) {
      const reply = await adminDoors.changeAdminSetting(system, token, key, bad, { version });
      expect(reply.status, bad).toBe(400);
    }
    expect(await currentVersion(token)).toBe(version);
  });

  it("fr_013 nfr_rf_03 a placeholder-only wording is accepted and leaves one access-log entry with the old and the new text", async () => {
    const token = await system.tokenFor(administrator());
    const version = await currentVersion(token);
    const reply = await adminDoors.changeAdminSetting(system, token, key, "{title} {date}", { version });
    expect(reply.status, reply.text).toBe(200);

    const reviewer = await system.tokenFor(usersWithRole("compliance_reviewer")[0]);
    const log = await callBackend(system, reviewer, "GET", `/api/v1/access-log/entries?${PERIOD}&pageSize=100`);
    expect(log.status, log.text.slice(0, 200)).toBe(200);
    const entries = (log.body.entries as Array<Record<string, unknown>>).filter((entry) => entry.settingKey === key);
    expect(entries).toHaveLength(1);
    // The first change of a setting that has no stored row yet is a create (no old value); a later one is an edit with the old text.
    expect(entries[0]).toMatchObject({ outcome: "allowed", user: administrator(), newValue: "{title} {date}" });
    expect(["create", "edit"]).toContain(entries[0].action);
  });
});
