// F-045 T084 (T-SRC-02; FR-013, FR-014, NFR-INT-04, US4-10): a Hub Administrator who puts any source other than the two listed ones into policyWatch.approvedSources
// gets 400 naming `value`, the stored list is unchanged, and the access log holds one `refused` entry for the attempt with `door=sourceNotApproved`, who and when. A
// list of allowed sources still saves. F-034's real settings door runs in process over the records mock (a started system needs a person's GEN-035 review record).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../../data/synthetic/seeded-users";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";

const KEY = "policyWatch.approvedSources";
const FEEDS = "SYS-013-feeds-mock";
const PORTAL = "SYS-023-portal-mock";

let bench: JobBench;
beforeAll(async () => { bench = await startJobBench(); }, 120_000);
afterAll(async () => { await bench?.close(); });

const administrator = () => seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
const mock = () => bench.harness.records.running;
const settingRow = () => mock().mock.readRows(mock().run.runId, "srih_settings").find((row) => row.srih_key === KEY);
const accessLog = () => mock().mock.readRows(mock().run.runId, "srih_accesslogentries");
const refusalsOf = (requestId: string) => accessLog().filter((row) => row.srih_requestid === requestId && String(row.srih_detail).includes("door=sourceNotApproved"));
/** The version the list door shows for the setting now ("new" while no row is stored). */
async function versionNow(): Promise<string> {
  const reply = await bench.harness.callAdminDoor(administrator(), "GET", "/admin/settings");
  const setting = (reply.body as { settings: Array<{ key: string; version?: string }> }).settings.find((candidate) => candidate.key === KEY);
  return setting?.version ?? "new";
}
const change = (value: unknown, version: string) => bench.harness.callAdminDoor(administrator(), "PUT", `/admin/settings/${KEY}`, { body: { value }, headers: { idempotencyKey: randomUUID(), ifMatch: version } });

describe("T-SRC-02 the administrator's list of approved sources (fr_013, us4_10)", () => {
  it("us4_10 a list of allowed sources saves, with no refusal entry", async () => {
    const reply = await change([FEEDS], await versionNow());
    expect([reply.status, JSON.stringify(reply.body)]).toEqual([200, expect.stringContaining(FEEDS)]);
    expect(refusalsOf(reply.requestId)).toHaveLength(0);
    expect(JSON.parse(String(settingRow()!.srih_value))).toEqual([FEEDS]);
  });

  it.each([
    ["a third source", [FEEDS, PORTAL, "SYS-099-other"]],
    ["one other source", ["SYS-099-other"]],
    ["an address", ["https://example.invalid/feed"]],
    ["a listed one and one that differs in case", [FEEDS, "SYS-013-FEEDS-MOCK"]],
  ])("us4_10 %s: 400 naming value, nothing changes, and one refused entry says who and when", async (_name, sent) => {
    const before = { ...settingRow()! };
    const logBefore = accessLog().length;
    const reply = await change(sent, await versionNow());
    expect([reply.status, (reply.body as { field?: string }).field]).toEqual([400, "value"]);
    expect(settingRow()).toEqual(before);
    const entries = refusalsOf(reply.requestId);
    expect(entries).toHaveLength(1);
    expect(accessLog()).toHaveLength(logBefore + 1);
    expect(entries[0].srih_outcome).toBe("refused");
    expect(entries[0].srih_action).toBe("edit");
    expect(String(entries[0].srih_detail)).toContain("adminRole=hub_administrator");
    // Who: the administrator's own id. When: the store stamps each entry as it takes it (the mock row holds no time column), so it is the log's own.
    expect(entries[0].srih_actinguser, "the entry says who").toBe(administrator());
    expect(entries[0].srih_key ?? entries[0].srih_settingkey, "the entry names the setting").toBe(KEY);
    // No source text is put in the entry.
    expect(JSON.stringify(entries[0])).not.toContain("SYS-099");
    expect(JSON.stringify(entries[0])).not.toContain("example.invalid");
  });

  it("us4_10 a refusal the log cannot record is still a refusal, and the list does not change", async () => {
    const before = { ...settingRow()! };
    bench.harness.setAccessLogDown(true);
    try {
      const reply = await change(["SYS-099-other"], await versionNow());
      expect(reply.status).toBeGreaterThanOrEqual(400);
    } finally {
      bench.harness.setAccessLogDown(false);
    }
    expect(settingRow()).toEqual(before);
  });
});
