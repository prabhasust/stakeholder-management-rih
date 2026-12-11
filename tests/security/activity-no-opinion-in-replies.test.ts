// F-035 T028 (TS-07 scan; FR-003, FR-010, SC-005, IT-34, NFR-PRV-04, FS-ACC-05): a JSON scan of every F-035 reply for every seeded
// user finds no field name that the canonical schemas class as `opinion`, and none of the key's sensitive or opinion texts.
// The names come from the canonical schemas (the key's `fieldNames`), not from this test, so a new opinion field is caught.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityKey, allFeedPages, PATH_KIND_OF } from "../support/activity-doors";
import { sweepProfilePath } from "../support/register-doors";

vi.setConfig({ testTimeout: 300_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Every property name in a JSON value, at any depth. */
function propertyNames(value: unknown, into: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) value.forEach((one) => propertyNames(one, into));
  else if (typeof value === "object" && value !== null) {
    for (const [name, inner] of Object.entries(value)) { into.add(name); propertyNames(inner, into); }
  }
  return into;
}

/** The key's opinion field names and texts, and the users the key judges. */
function whatToFind() {
  const names = new Set<string>();
  const texts = new Set<string>();
  const users = new Set<string>();
  for (const entry of activityKey().entries) {
    users.add(entry.seededUser);
    for (const name of entry.expected.neverSeen?.fieldNames ?? []) names.add(name);
    for (const text of entry.expected.neverSeen?.texts ?? []) texts.add(text);
  }
  return { names, texts, users: [...users] };
}

describe("TS-07 no opinion in any reply", () => {
  it("fr_010 the key names opinion field names and texts to look for", () => {
    const { names, texts } = whatToFind();
    expect(names.size).toBeGreaterThan(0);
    expect(texts.size).toBeGreaterThan(0);
  });

  it("fs_acc_05 no reply to any F-035 read or write door has an opinion field name or holds an opinion text", async () => {
    const { names, texts, users } = whatToFind();
    for (const user of users) {
      const token = await system.tokenFor(user);
      const replies: DoorReply[] = [
        ...(await Promise.all(["all", "followed", "owned", "mentioned"].map((filter) => allFeedPages(system, user, filter, 100)))).flat(),
        await callBackend(system, token, "GET", `${ACTIVITY_BASE}/following?pageSize=100`),
        await callBackend(system, token, "GET", `${ACTIVITY_BASE}/colleagues?q=an`),
      ];
      // A record's own pages and each write door's answer, for the records the user's first feed page names.
      const items = replies.flatMap((reply) => (reply.body?.items ?? []) as Array<{ itemKind: string; id: string; record: { kind: string; id: string } }>).slice(0, 6);
      for (const item of items) {
        const kind = PATH_KIND_OF[item.record.kind];
        const id = item.record.id;
        if (kind) {
          replies.push(await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}`));
          replies.push(await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${id}/social`));
        }
        replies.push(await callBackend(system, token, "PUT", `${ACTIVITY_BASE}/items/${item.itemKind}/${item.id}/noted`, { headers: { "idempotency-key": randomUUID() } }));
        replies.push(await callBackend(system, token, "DELETE", `${ACTIVITY_BASE}/items/${item.itemKind}/${item.id}/noted`, { headers: { "idempotency-key": randomUUID() } }));
      }
      expect(replies.length).toBeGreaterThan(0);
      for (const reply of replies) {
        const found = propertyNames(reply.body);
        for (const name of names) expect(found.has(name), `${user}: an opinion field name ${name} is in a reply`).toBe(false);
        for (const text of texts) expect(reply.text, `${user}: an opinion text is in a reply`).not.toContain(text);
      }
    }
  });
});
