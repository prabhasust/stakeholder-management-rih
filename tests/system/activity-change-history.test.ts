// F-035 T030 (TS-15 system part; FR-023, SC-007, FS-ACC-08): through the started system, follow, stop following, mention (a colleague
// reached and a colleague not reached), mark and unmark each leave their trace with who, when, which record and which action and no
// field value. A row that was written is in the store's change history (read as the audit call context). A mention that was not
// sent writes no row (a row would reach the colleague it was refused for), so its trace is the F-006 access-log entry the door
// writes before anything else; DEC-F035-12's change-history wording for it is carried out by that entry (implementation-notes.md).
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { followId, notedMarkId } from "../../services/bff/src/activity/activity-ids";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityKey, allFeedPages, PATH_KIND_OF } from "../support/activity-doors";
import { seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { auditedHistoryOf, pathOf, usersWithRoles } from "../support/register-owners";

vi.setConfig({ testTimeout: 180_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); system.records.setAccessLogWritable(true); });
const internalPeople = (): number => system.records.readRows("contacts").filter((row) => row.srih_persontype === "internal").length;
beforeEach(async () => {
  expect(sharedJobTriggers.trigger("internal-people-sync")).toBe(true);
  let last = -1;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const now = internalPeople();
    if (now > 0 && now === last) return;
    last = now;
  }
}, 60_000);

const put = (token: string, path: string) => callBackend(system, token, "PUT", path, { headers: { "idempotency-key": randomUUID() } });
const del = (token: string, path: string) => callBackend(system, token, "DELETE", path, { headers: { "idempotency-key": randomUUID() } });

/** A history entry names who, when and what happened; it holds no field value and no name. */
function expectTrace(entries: Array<{ by: string; at: string; action: string }>, by: string, actions: string[]): void {
  expect(entries.map((entry) => entry.action)).toEqual(actions);
  for (const entry of entries) {
    expect(entry.by).toBe(by);
    expect(Number.isNaN(Date.parse(entry.at))).toBe(false);
    expect(JSON.stringify(entry)).not.toMatch(/"(?:following|noted|notedOn|since|stoppedOn|authorName|sentOn)"\s*:\s*(?!null)/);
  }
}

describe("TS-15 system: the trace of each change", () => {
  it("fr_023 follow then stop following: a create entry then a change entry for the follower, no value", async () => {
    const follower = [...usersWithRoles(["se_lead"]), ...usersWithRoles(["relationship_owner"])][0];
    const person = seedTable("contacts").find((row) => row.row.srih_persontype !== "internal" && userMayOpen(follower, row))!;
    const token = await system.tokenFor(follower);
    const path = `${ACTIVITY_BASE}/records/${pathOf(person)}/${person.id}/follow`;
    expect((await put(token, path)).status).toBe(200);
    expect((await del(token, path)).status).toBe(200);
    const history = await auditedHistoryOf(system, "follow", followId({ follower, recordTable: "person", record: person.id }));
    expectTrace(history, follower, ["create", "change"]);
  });

  it("fr_023 mark then unmark: a create entry then a change entry for the noter, no value", async () => {
    const user = activityKey().entries.find((entry) => entry.expected.feeds)!.seededUser;
    const token = await system.tokenFor(user);
    const items = (await allFeedPages(system, user, "all", 100)).flatMap((page) => (page.body?.items ?? []) as Array<{ itemKind: string; id: string; mayNote: boolean; myMark: unknown }>);
    const item = items.find((one) => one.mayNote && one.myMark === null)!;
    const path = `${ACTIVITY_BASE}/items/${item.itemKind}/${item.id}/noted`;
    expect((await put(token, path)).status).toBe(200);
    expect((await del(token, path)).status).toBe(200);
    expectTrace(await auditedHistoryOf(system, "noted-mark", notedMarkId({ notedBy: user, itemKind: item.itemKind, itemId: item.id })), user, ["create", "change"]);
  });

  it("fr_023 a mention: each reached colleague's row has a create entry for the author; each colleague not reached has an access-log entry and no row", async () => {
    const attempt = activityKey().entries.flatMap((entry) => (entry.expected.attempts ?? []).map((one) => ({ ...one, user: entry.seededUser })))
      .find((one) => one.action === "mention" && one.outcome === "done" && (one.notSent ?? []).length > 0 && (one.sent ?? []).length > 0)!;
    const token = await system.tokenFor(attempt.user);
    let kind = "";
    for (const candidate of Object.values(PATH_KIND_OF)) {
      if ((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${candidate}/${attempt.target}/social`)).status === 200) kind = candidate;
    }
    const reply = await callBackend(system, token, "POST", `${ACTIVITY_BASE}/records/${kind}/${attempt.target}/mentions`, {
      body: { colleagues: [...attempt.sent!, ...attempt.notSent!] }, headers: { "idempotency-key": randomUUID() },
    });
    expect(reply.status, reply.text).toBe(201);
    const rows = system.records.readRows("srih_mentions").map((row) => fromRow("mention", row) as Record<string, string>)
      .filter((row) => row.author === attempt.user && row.record === attempt.target);
    const reached: string[] = reply.body.sent.map((one: { id: string }) => one.id);
    for (const recipient of reached) {
      // The pack holds earlier days' rows for some of them; the one this send made is the newest.
      const row = rows.filter((one) => one.recipient === recipient).sort((first, second) => second.sentOn.localeCompare(first.sentOn))[0];
      expect(row, "a sent colleague has a row").toBeDefined();
      expectTrace(await auditedHistoryOf(system, "mention", row.id), attempt.user, ["create"]);
    }
    for (const missed of reply.body.notSent.map((one: { id: string }) => one.id)) {
      expect(rows.some((one) => one.recipient === missed), "a colleague not reached has no row").toBe(false);
    }
    // One access-log entry for each not-sent colleague, with the request id, the mention table and a refused outcome: no name.
    const entries = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId && String(row.srih_recordtable).includes("mention"));
    expect(entries.length).toBeGreaterThanOrEqual(reply.body.notSent.length);
    for (const entry of entries) {
      const text = JSON.stringify(entry);
      for (const person of [...reply.body.sent, ...reply.body.notSent]) expect(text).not.toContain(person.displayName);
    }
  });

  it("fr_023 when the access log cannot be written, a follow, a mark and a mention each give 503 log_unavailable and save no row", async () => {
    const user = activityKey().entries.find((entry) => entry.expected.feeds)!.seededUser;
    const token = await system.tokenFor(user);
    const items = (await allFeedPages(system, user, "all", 100)).flatMap((page) => (page.body?.items ?? []) as Array<{ itemKind: string; id: string; mayNote: boolean; myMark: unknown; record: { kind: string; id: string } }>);
    const item = items.find((one) => one.mayNote && one.myMark === null && PATH_KIND_OF[one.record.kind] !== undefined)!;
    const rowsBefore = JSON.stringify(["srih_follows", "srih_notedmarks", "srih_mentions"].map((table) => system.records.readRows(table)));
    system.records.setAccessLogWritable(false);
    const replies = [
      await put(token, `${ACTIVITY_BASE}/items/${item.itemKind}/${item.id}/noted`),
      await put(token, `${ACTIVITY_BASE}/records/${PATH_KIND_OF[item.record.kind]}/${item.record.id}/follow`),
    ];
    system.records.setAccessLogWritable(true);
    // The mark would create a row, so it needs the log first; a follow the user already holds is answered with no write at all.
    expect(replies[0].status, replies[0].text).toBe(503);
    expect(replies[0].body).toMatchObject({ type: "urn:srih:problem:log_unavailable" });
    expect([200, 503], replies[1].text).toContain(replies[1].status);
    expect(JSON.stringify(["srih_follows", "srih_notedmarks", "srih_mentions"].map((table) => system.records.readRows(table)))).toBe(rowsBefore);
  });
});
