// F-035 T028 (TS-32; FR-010, FR-023, NFR-PRV-04, FS-ACC-05): no backend log line and no access-log entry holds a field value, a
// sensitive or opinion text from the key, or a record name, after the F-035 doors have been used for reads and for every write.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityKey, allFeedPages, PATH_KIND_OF } from "../support/activity-doors";
import { sweepProfilePath } from "../support/register-doors";

vi.setConfig({ testTimeout: 300_000 });

const lines: string[] = [];
let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: (line) => { lines.push(line); } }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-32 nothing a person wrote is logged", () => {
  it("fs_acc_05 after reads, a follow, a mention and a mark for each key user: no log line or access-log entry holds a key text or a record name", async () => {
    const texts = new Set<string>();
    for (const entry of activityKey().entries) for (const text of entry.expected.neverSeen?.texts ?? []) texts.add(text);
    expect(texts.size).toBeGreaterThan(0);

    const names = new Set<string>();
    const users = [...new Set(activityKey().entries.map((entry) => entry.seededUser))].slice(0, 6);
    for (const user of users) {
      const token = await system.tokenFor(user);
      const pages = await allFeedPages(system, user, "all", 100);
      const items = pages.flatMap((page) => (page.body?.items ?? []) as Array<{ itemKind: string; id: string; record: { kind: string; id: string; name: string } }>);
      for (const item of items) names.add(item.record.name);
      for (const item of items.slice(0, 3)) {
        const kind = PATH_KIND_OF[item.record.kind];
        const id = item.record.id;
        await callBackend(system, token, "PUT", `${ACTIVITY_BASE}/items/${item.itemKind}/${item.id}/noted`, { headers: { "idempotency-key": randomUUID() } });
        if (kind) {
          await callBackend(system, token, "PUT", `${ACTIVITY_BASE}/records/${kind}/${id}/follow`, { headers: { "idempotency-key": randomUUID() } });
          await callBackend(system, token, "POST", `${ACTIVITY_BASE}/records/${kind}/${id}/mentions`, { body: { colleagues: [randomUUID()] }, headers: { "idempotency-key": randomUUID() } });
        }
      }
    }
    expect(names.size).toBeGreaterThan(0);

    const logged = [...lines, ...system.records.accessLogRows().map((row) => JSON.stringify(row))];
    expect(logged.length).toBeGreaterThan(0);
    for (const line of logged) {
      for (const text of texts) expect(line).not.toContain(text);
      // A record's name is longer than a few letters and not a word the log itself uses.
      for (const name of names) if (name.length >= 8) expect(line, `a record name is in a log line`).not.toContain(name);
    }
  });
});
