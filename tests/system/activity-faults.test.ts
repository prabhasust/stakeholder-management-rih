// F-035 T029 (TS-20 backend part; FR-025, FR-026, SC-010, IT-121): each of the 10 operations under each of the five fault modes of
// the records mock. A read gives 503 or 429 with `Retry-After` and never a partial page; a write gives 503, 429 or `outcome_unknown`
// and nothing is half written (the four tables are as they were). `bad_data` and `duplicate` may also be answered with a reply
// that holds each item once and matches the contract (the store's answer was usable). The circuit breaker opens after a few
// failures, so each fault runs on its own system; inside one fault the breaker's 503 is the same answer as the store's.
import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACTIVITY_BASE, activityContractErrors, allFeedPages, feedEntriesByUser, PATH_KIND_OF } from "../support/activity-doors";
import { sweepProfilePath } from "../support/register-doors";

vi.setConfig({ testTimeout: 600_000 });

const FAULTS: readonly Exclude<FaultMode, "none">[] = ["down", "slow", "throttled", "bad_data", "duplicate"];
const TABLES = ["srih_activities", "srih_follows", "srih_mentions", "srih_notedmarks"] as const;
const storedState = (system: StartedSystem): string => JSON.stringify(TABLES.map((table) => system.records.readRows(table)));

interface Call { name: string; write: boolean; run: (token: string) => Promise<DoorReply>; schema?: string }

/** The ten operations, each asked about a real record and a real item of one seeded user's feed. */
async function callsFor(system: StartedSystem, user: string): Promise<Call[]> {
  const items = (await allFeedPages(system, user, "all", 100)).flatMap((page) => (page.body?.items ?? []) as Array<{ itemKind: string; id: string; record: { kind: string; id: string } }>);
  const first = items.find((item) => PATH_KIND_OF[item.record.kind] !== undefined);
  if (!first) throw new Error("The chosen user has no feed item on a record.");
  const kind = PATH_KIND_OF[first.record.kind];
  const id = first.record.id;
  const key = () => ({ "idempotency-key": randomUUID() });
  return [
    { name: "listFeed", write: false, schema: "FeedPage", run: (t) => callBackend(system, t, "GET", `${ACTIVITY_BASE}/feed?pageSize=20`) },
    { name: "listFollowing", write: false, schema: "FollowingPage", run: (t) => callBackend(system, t, "GET", `${ACTIVITY_BASE}/following`) },
    { name: "listColleagues", write: false, schema: "ColleagueList", run: (t) => callBackend(system, t, "GET", `${ACTIVITY_BASE}/colleagues?q=an`) },
    { name: "listRecordActivity", write: false, schema: "RecordActivityPage", run: (t) => callBackend(system, t, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}`) },
    { name: "getRecordSocial", write: false, schema: "RecordSocial", run: (t) => callBackend(system, t, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`) },
    { name: "followRecord", write: true, schema: "FollowResult", run: (t) => callBackend(system, t, "PUT", `${ACTIVITY_BASE}/records/${kind}/${id}/follow`, { headers: key() }) },
    { name: "stopFollowing", write: true, schema: "FollowResult", run: (t) => callBackend(system, t, "DELETE", `${ACTIVITY_BASE}/records/${kind}/${id}/follow`, { headers: key() }) },
    { name: "sendMention", write: true, schema: "MentionResult", run: (t) => callBackend(system, t, "POST", `${ACTIVITY_BASE}/records/${kind}/${id}/mentions`, { body: { colleagues: [randomUUID()] }, headers: key() }) },
    { name: "markNoted", write: true, schema: "MarkResult", run: (t) => callBackend(system, t, "PUT", `${ACTIVITY_BASE}/items/${first.itemKind}/${first.id}/noted`, { headers: key() }) },
    { name: "removeNotedMark", write: true, schema: "MarkResult", run: (t) => callBackend(system, t, "DELETE", `${ACTIVITY_BASE}/items/${first.itemKind}/${first.id}/noted`, { headers: key() }) },
  ];
}

/** Every `id` of a list in a reply appears once (a duplicate row from the store is never passed on). */
function eachItemOnce(body: unknown): boolean {
  const items = (body as { items?: Array<{ id: string }> } | undefined)?.items;
  return items === undefined || new Set(items.map((item) => item.id)).size === items.length;
}

describe.each(FAULTS)("TS-20 backend: the store is %s", (fault) => {
  it(`fr_025 every operation answers a problem or a usable reply, never a partial page, and no write is half done`, async () => {
    const system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
    try {
      const user = [...feedEntriesByUser().keys()][0];
      const token = await system.tokenFor(user);
      const calls = await callsFor(system, user);
      for (const call of calls) {
        const before = storedState(system);
        system.records.setFault(fault);
        let reply: DoorReply;
        try { reply = await call.run(token); } finally { system.records.setFault("none"); }
        const label = `${fault} ${call.name}: ${reply.text.slice(0, 160)}`;
        if (reply.status === 200 || reply.status === 201) {
          // Only the two data faults may leave the store answering; an outage or throttling cannot give a usable reply.
          expect(["bad_data", "duplicate"], label).toContain(fault);
          if (call.schema) expect(activityContractErrors(call.schema, reply.body), label).toEqual([]);
          expect(eachItemOnce(reply.body), label).toBe(true);
          continue;
        }
        // With a usable store the mention's made-up colleague is the one legitimate refusal (400 `colleagues`), and nothing is saved.
        const dataFault = fault === "bad_data" || fault === "duplicate";
        expect(dataFault && call.name === "sendMention" ? [400, 429, 503] : [429, 503], label).toContain(reply.status);
        expect(reply.body.type, label).toMatch(/^urn:srih:problem:/);
        // A problem holds no page, item or row.
        for (const part of ["items", "colleagues", "records", "sent", "notSent", "nextCursor"]) expect(reply.body[part], `${label} ${part}`).toBeUndefined();
        if (reply.status === 429) expect(Number(reply.headers["retry-after"]), label).toBeGreaterThanOrEqual(1);
        if (call.write) expect(storedState(system), `${label}: nothing half written`).toBe(before);
        else expect(call.write).toBe(false);
      }
    } finally {
      await system.stop();
    }
  });
});
