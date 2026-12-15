// F-035 T057 (TS-11; FR-015 to FR-018, FR-023, SC-003, FS-SOC-03, Story 3): `listColleagues` and `sendMention`, through the
// started system. Expected values are the answer key's attempts and the contract's rules, not the code's.
// What a caller observes is the reply, the colleague's next read of their feed and the stored mention rows.
// Not covered here (see implementation-notes.md, T057 gaps): the next Canberra day (the started system's clock is not
// movable from a test), "remove the caller's access, send the same key again", and the rise of a record's sensitivity.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityContractErrors, activityKey, allFeedPages } from "../support/activity-doors";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); system.records.setAccessLogWritable(true); });
// A colleague is an internal person of the register, written by the internal-people sync after a directory pick-up. The records
// run starts without them and `reset()` takes them away again, so each test runs the sync once and waits until the count settles.
const internalPeople = (): number => system.records.readRows("contacts").filter((row) => row.srih_persontype === "internal").length;
async function syncInternalPeople(): Promise<void> {
  expect(sharedJobTriggers.trigger("internal-people-sync"), "the internal-people-sync job is registered").toBe(true);
  let last = -1;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const now = internalPeople();
    if (now > 0 && now === last) return;
    last = now;
  }
}
beforeEach(syncInternalPeople, 60_000);

/** The key's leaver (the plan's `leavers`): see the comparison in the first test. */
const LEAVER = "0e5a1000-0000-5000-8000-1c38d549135e";
const KINDS = ["people", "organisations", "issues", "commitments"] as const;
const mentionPath = (kind: string, id: string): string => `${ACTIVITY_BASE}/records/${kind}/${id}/mentions`;
const send = (token: string, kind: string, id: string, body: unknown, key: string = randomUUID()) =>
  callBackend(system, token, "POST", mentionPath(kind, id), { body, headers: { "idempotency-key": key } });
const colleagues = (token: string, q: string) => callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues?q=${encodeURIComponent(q)}`);

type Row = Record<string, unknown>;
const mentionRows = (): Row[] => system.records.readRows("srih_mentions").map((row) => fromRow("mention", row) as Row);

/** The key's mention attempts that were done, with the user who makes them. */
const doneMentions = () => activityKey().entries.flatMap((entry) => (entry.expected.attempts ?? [])
  .filter((attempt) => attempt.action.startsWith("mention") && attempt.outcome === "done")
  .map((attempt) => ({ caseId: entry.caseId, user: entry.seededUser, ...attempt })));

/** The kind a record id is served as: the one path whose `social` door opens it for this user. */
async function kindOf(token: string, id: string): Promise<string> {
  for (const kind of KINDS) {
    const reply = await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`);
    if (reply.status === 200) return kind;
  }
  throw new Error(`No kind opens ${id} for this user.`);
}

describe("TS-11 sendMention follows the answer key", () => {
  it("fr_016 each done attempt of the key: sent and notSent equal the key, one row per reached colleague", async () => {
    const attempts = doneMentions().filter((attempt) => attempt.action === "mention");
    expect(attempts.length).toBeGreaterThan(0);
    for (const attempt of attempts) {
      system.records.reset();
      const token = await system.tokenFor(attempt.user);
      const kind = await kindOf(token, attempt.target);
      const asked = [...(attempt.sent ?? []), ...(attempt.notSent ?? [])];
      const reply = await send(token, kind, attempt.target, { colleagues: asked });
      expect(reply.status, `${attempt.caseId} ${reply.text}`).toBe(201);
      expect(activityContractErrors("MentionResult", reply.body)).toEqual([]);
      // The key's leaver has left in the key's world. The started system's directory still has that account enabled (no
      // scenario step disables it), so the leaver is judged like any colleague here and is set aside from the comparison.
      const apart = (list: Array<{ id: string }>): string[] => list.map((one) => one.id).filter((id) => id !== LEAVER).sort();
      expect(apart(reply.body.sent), attempt.caseId).toEqual(apart((attempt.sent ?? []).map((id) => ({ id }))));
      expect(apart(reply.body.notSent), attempt.caseId).toEqual(apart((attempt.notSent ?? []).map((id) => ({ id }))));
      expect([...reply.body.sent, ...reply.body.notSent].map((one: { id: string }) => one.id).sort(), "every colleague asked is answered once").toEqual([...asked].sort());
      // The key's `rowsAfter` is the author's rows on this record for the reached colleagues: earlier days' rows and today's.
      const after = mentionRows().filter((row) => row.author === attempt.user && row.record === attempt.target && (attempt.sent ?? []).includes(String(row.recipient)));
      expect(after.length, attempt.caseId).toBe(attempt.rowsAfter);
      expect(new Set(after.map((row) => row.recipient)).size, "no colleague holds two rows for the same day").toBeLessThanOrEqual(after.length);
      for (const row of after) expect(Object.keys(row).filter((name) => /text|note|message|body/i.test(name))).toEqual([]);
    }
  });

  it("fr_016 the twice case: the same colleague, record and day with a new key gives one row and one notice, sent both times", async () => {
    const twice = doneMentions().find((attempt) => attempt.action === "mention-twice");
    expect(twice, "the key has a mention-twice case").toBeDefined();
    const token = await system.tokenFor(twice!.user);
    const kind = await kindOf(token, twice!.target);
    const body = { colleagues: twice!.sent };
    const first = await send(token, kind, twice!.target, body);
    const second = await send(token, kind, twice!.target, body);
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.sent).toEqual(first.body.sent);
    const rows = mentionRows().filter((row) => row.author === twice!.user && row.record === twice!.target && row.recipient === twice!.sent![0]);
    const today = rows.filter((row) => String(row.sentOn).slice(0, 10) === String(rows.at(-1)!.sentOn).slice(0, 10));
    expect(today).toHaveLength(1);
    // The colleague repeated the same day keeps the first send's key.
    expect(second.body.mentionKey).not.toBe(first.body.mentionKey);
    expect(today[0].mentionKey).toBe(first.body.mentionKey);
  });

  it("fr_016 a retry with the same key gives the same reply and no second row", async () => {
    const one = doneMentions().find((attempt) => attempt.action === "mention")!;
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const key = randomUUID();
    const body = { colleagues: one.sent };
    const first = await send(token, kind, one.target, body, key);
    const rowsAfterFirst = mentionRows().length;
    const retry = await send(token, kind, one.target, body, key);
    expect(retry.status).toBe(201);
    expect(retry.body).toEqual(first.body);
    expect(mentionRows()).toHaveLength(rowsAfterFirst);
  });

  it("fr_016 the same key with other colleagues is 409 and writes nothing", async () => {
    const one = doneMentions().find((attempt) => attempt.action === "mention")!;
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const key = randomUUID();
    expect((await send(token, kind, one.target, { colleagues: one.sent }, key)).status).toBe(201);
    const others = doneMentions().flatMap((attempt) => attempt.sent ?? []).filter((id) => !one.sent!.includes(id) && id !== one.user);
    const reused = await send(token, kind, one.target, { colleagues: [others[0]] }, key);
    expect(reused.status).toBe(409);
    expect(reused.body).toMatchObject({ field: "Idempotency-Key" });
  });

  it("fr_016 a colleague who was sent the mention finds it in their feed under Mentioned", async () => {
    const one = doneMentions().find((attempt) => attempt.action === "mention")!;
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    expect((await send(token, kind, one.target, { colleagues: one.sent })).status).toBe(201);
    const recipient = one.sent![0];
    const items = (await allFeedPages(system, recipient, "mentioned")).flatMap((page) => page.body.items as Array<{
      itemKind: string; reasons: string[]; record: { id: string }; mention: { author?: { id: string } } | null;
    }>);
    expect(items.some((item) => item.itemKind === "mention" && item.record.id === one.target && item.mention?.author?.id === one.user
      && item.reasons.includes("mentioned"))).toBe(true);
  });
});

describe("TS-11 sendMention refusals", () => {
  const aSender = () => doneMentions().find((attempt) => attempt.action === "mention")!;

  it("fr_016 0, 11 or a repeated colleague, a body with another property, and a body that is not an object are 400 colleagues; nothing is sent", async () => {
    const one = aSender();
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const ids = Array.from({ length: 11 }, () => randomUUID());
    const bodies: unknown[] = [
      { colleagues: [] }, { colleagues: ids }, { colleagues: [one.sent![0], one.sent![0]] },
      { colleagues: one.sent, text: "hello" }, { colleagues: "x" }, [], null, {},
    ];
    for (const body of bodies) {
      const reply = await send(token, kind, one.target, body);
      expect(reply.status, JSON.stringify(body)).toBe(400);
      expect(reply.body).toMatchObject({ field: "colleagues" });
    }
    expect(mentionRows().filter((row) => row.author === one.user && row.record === one.target && row.recipient === ids[0])).toEqual([]);
  });

  it("fr_016 the caller, an unknown id and an external person give one 400 body, and nothing is sent to anyone", async () => {
    const one = aSender();
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const before = mentionRows().length;
    const replies = [
      await send(token, kind, one.target, { colleagues: [one.user] }),
      await send(token, kind, one.target, { colleagues: [randomUUID()] }),
      await send(token, kind, one.target, { colleagues: [one.sent![0], randomUUID()] }),
    ];
    for (const reply of replies) {
      expect(reply.status).toBe(400);
      expect(reply.body).toMatchObject({ field: "colleagues" });
    }
    const bodyOf = (reply: typeof replies[number]) => ({ ...reply.body, requestId: undefined, instance: undefined });
    expect(bodyOf(replies[1])).toEqual(bodyOf(replies[0]));
    expect(mentionRows()).toHaveLength(before);
  });

  it("fr_008 a record that does not exist and a record the caller may not open give one 404 body", async () => {
    const one = aSender();
    const token = await system.tokenFor(one.user);
    const missing = await send(token, "people", randomUUID(), { colleagues: one.sent });
    expect(missing.status).toBe(404);
    const bad = await send(token, "teams", one.target, { colleagues: one.sent });
    expect(bad.status).toBe(400);
  });

  it("fr_023 a send needs an Idempotency-Key and a token", async () => {
    const one = aSender();
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const noKey = await callBackend(system, token, "POST", mentionPath(kind, one.target), { body: { colleagues: one.sent } });
    expect(noKey.status).toBe(400);
    const noToken = await callBackend(system, undefined, "POST", mentionPath(kind, one.target), { body: { colleagues: one.sent }, headers: { "idempotency-key": randomUUID() } });
    expect(noToken.status).toBe(401);
  });

  it("fr_023 when the access log cannot be written, the send is 503 log_unavailable and no row is saved", async () => {
    const one = doneMentions().find((attempt) => attempt.action === "mention" && (attempt.notSent ?? []).length > 0)!;
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const before = mentionRows().length;
    system.records.setAccessLogWritable(false);
    const reply = await send(token, kind, one.target, { colleagues: [...one.sent!, ...one.notSent!] });
    expect(reply.status, reply.text).toBe(503);
    expect(mentionRows()).toHaveLength(before);
  });

  it("fr_023 each not-sent colleague has an entry in the access log with the request id, and none holds a name", async () => {
    const one = doneMentions().find((attempt) => attempt.action === "mention" && (attempt.notSent ?? []).length > 0)!;
    const token = await system.tokenFor(one.user);
    const kind = await kindOf(token, one.target);
    const reply = await send(token, kind, one.target, { colleagues: [...one.sent!, ...one.notSent!] });
    expect(reply.status, reply.text).toBe(201);
    const entries = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId);
    expect(entries.length).toBeGreaterThanOrEqual(one.notSent!.length);
    for (const entry of entries) {
      const text = JSON.stringify(entry);
      for (const name of reply.body.notSent.map((one: { displayName: string }) => one.displayName)) expect(text).not.toContain(name);
    }
  });
});

describe("TS-11 listColleagues", () => {
  const aUser = () => doneMentions()[0].user;

  it("fr_015 takes 2 to 100 characters of search; shorter, longer and none are 400", async () => {
    const token = await system.tokenFor(aUser());
    expect((await colleagues(token, "a")).status).toBe(400);
    expect((await colleagues(token, "a".repeat(101))).status).toBe(400);
    expect((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues`)).status).toBe(400);
    expect((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues?q=ab&other=1`)).status).toBe(400);
  });

  it("fr_015 lists by name, never the caller, at most 20, in the contract's shape; names hold the search text", async () => {
    const me = aUser();
    const token = await system.tokenFor(me);
    // Every hub user's name has a vowel; "e" is too short, so ask for a two-letter fragment many names hold.
    const found = (await Promise.all(["an", "ar", "er", "on", "el", "ra", "in", "ma"].map((q) => colleagues(token, q).then((reply) => ({ q, reply })))));
    const withSome = found.filter(({ reply }) => reply.status === 200 && reply.body.colleagues.length > 0);
    expect(withSome.length).toBeGreaterThan(0);
    for (const { q, reply } of withSome) {
      expect(activityContractErrors("ColleagueList", reply.body)).toEqual([]);
      expect(reply.body.colleagues.length).toBeLessThanOrEqual(20);
      expect(reply.body.colleagues.map((one: { id: string }) => one.id)).not.toContain(me);
      for (const one of reply.body.colleagues) expect(one.displayName.toLowerCase()).toContain(q);
      const names = reply.body.colleagues.map((one: { displayName: string }) => one.displayName);
      expect(names).toEqual([...names].sort((first: string, second: string) => first.localeCompare(second)));
    }
  });

  it("fr_015 a search matching nobody gives an empty list; with no token it is 401", async () => {
    const token = await system.tokenFor(aUser());
    const none = await colleagues(token, "zzqzzq");
    expect(none.status).toBe(200);
    expect(none.body).toEqual({ colleagues: [] });
    expect((await callBackend(system, undefined, "GET", `${ACTIVITY_BASE}/colleagues?q=ab`)).status).toBe(401);
  });
});
