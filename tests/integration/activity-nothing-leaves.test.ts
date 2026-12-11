// F-035 T054 (TS-16; FR-017, FR-022, SC-006, IT-127, NFR-INT-13, BI-19, BRU-12, FS-SOC-06, Story 6 sc. 6, 7): nothing a user does with the
// feed leaves the hub. A run follows, mentions and marks, then reads what the other mocks were asked and the hub's own source:
// no request to the documents or SaaS mocks holds an F-035 row id, record id or colleague id, and the code under F-035's folders
// holds no sender (mail, message, push, webhook, export). `nothing-leaves.test.ts` keeps scanning the whole code base, F-035's included.
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { ACTIVITY_BASE, activityKey, allFeedPages, PATH_KIND_OF } from "../support/activity-doors";

vi.setConfig({ testTimeout: 300_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const F035_SOURCES = ["services/bff/src/activity", "apps/web/src/features/activity", "apps/web/src/shared/feed"];
const F035_API_FILES = readdirSync("services/bff/src/api").filter((name) => name.startsWith("activity-")).map((name) => `services/bff/src/api/${name}`);

function sourcesUnder(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = `${directory}/${name}`;
    if (statSync(path).isDirectory()) return sourcesUnder(path);
    // `activity-types.ts` is generated from the contract's text (`npm run generate:api-types`), which says "email" and "webhooks".
    return /\.(ts|tsx)$/.test(path) && !/\.test\./.test(path) && !path.endsWith("activity-types.ts") ? [path] : [];
  });
}

describe("TS-16 nothing leaves", () => {
  it("fr_017 after follows, mentions and marks, the documents and SaaS mocks were asked nothing that holds an F-035 id", async () => {
    // Colleagues exist only after the internal-people sync; the mention needs one.
    expect(sharedJobTriggers.trigger("internal-people-sync")).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const done: string[] = [];
    const attempt = activityKey().entries.flatMap((entry) => (entry.expected.attempts ?? []).map((one) => ({ ...one, user: entry.seededUser })))
      .find((one) => one.action === "mention" && one.outcome === "done" && (one.sent ?? []).length > 0)!;
    const token = await system.tokenFor(attempt.user);
    for (const kind of Object.values(PATH_KIND_OF)) {
      if ((await callBackend(system, token, "GET", `${ACTIVITY_BASE}/records/${kind}/${attempt.target}/social`)).status !== 200) continue;
      const sent = await callBackend(system, token, "POST", `${ACTIVITY_BASE}/records/${kind}/${attempt.target}/mentions`, { body: { colleagues: attempt.sent }, headers: { "idempotency-key": randomUUID() } });
      expect(sent.status, sent.text).toBe(201);
      if (kind !== "commitments") await callBackend(system, token, "PUT", `${ACTIVITY_BASE}/records/${kind}/${attempt.target}/follow`, { headers: { "idempotency-key": randomUUID() } });
    }
    const items = (await allFeedPages(system, attempt.user, "all", 100)).flatMap((page) => (page.body?.items ?? []) as Array<{ id: string; itemKind: string; mayNote: boolean }>);
    const noteable = items.find((item) => item.mayNote);
    if (noteable) await callBackend(system, token, "PUT", `${ACTIVITY_BASE}/items/${noteable.itemKind}/${noteable.id}/noted`, { headers: { "idempotency-key": randomUUID() } });

    // What F-035 made: the ids of its rows, the record and the people.
    for (const table of ["srih_mentions", "srih_follows", "srih_notedmarks"]) {
      for (const row of system.records.readRows(table)) done.push(String((fromRow(table === "srih_mentions" ? "mention" : table === "srih_follows" ? "follow" : "noted-mark", row) as { id: string }).id));
    }
    done.push(attempt.target, attempt.user, ...(attempt.sent ?? []));
    expect(done.length).toBeGreaterThan(3);

    const asked = JSON.stringify([system.documents.requestLog(), await system.saas.requests()]);
    for (const id of done) expect(asked, `a mock was asked about ${id}`).not.toContain(id);
  });

  it("fr_017 the code under F-035's folders has no sender, no outside address and no export", () => {
    const files = [...F035_SOURCES.flatMap(sourcesUnder), ...F035_API_FILES];
    expect(files.length, "the scan must read files").toBeGreaterThan(10);
    for (const path of files) {
      const text = readFileSync(path, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(text, `${path} reaches a sender`).not.toMatch(/nodemailer|\bsmtp\b|sendMail|twilio|sendgrid|mailto:|graph\.microsoft\.com|webhook|web-push|sendNotification/i);
      expect(text, `${path} makes an outside call`).not.toMatch(/node:https|http\.request|net\.connect|node:dns/);
      expect(text, `${path} holds an outside address`).not.toMatch(/https?:\/\/(?!localhost|127\.0\.0\.1|www\.w3\.org)/);
    }
  });
});
