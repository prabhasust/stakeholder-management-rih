// F-030 T030 (the recorded replies the component tests use): the started system is asked for four packs, and what it answers is
// written to `tests/fixtures/briefing-web/replies.json`, so the web tests in jsdom are driven by real replies and not by objects typed
// by hand. The four are chosen from the answer key: a pack with lines in several sections, one with a notice that the user's role gets no AI,
// one that is shortened, and one with nothing recorded. The seal is a real seal of this run, so it is never reused after a restart.
import { mkdirSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey, counted, type KeyEntry } from "../support/briefing-pack";
import { generate, packOf, tokenOf } from "../support/briefing-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ok = (entry: KeyEntry) => entry.access === "ok" && entry.filterCase === "default";
const lines = (entry: KeyEntry) => entry.sections.reduce((total, section) => total + section.lines.length, 0);

describe("recording the replies of the web tests", () => {
  it("fr_031 writes four replies from the started system", async () => {
    const entries = briefingKey().entries.filter((entry) => entry.subjectKind !== "meeting" && ok(entry));
    const rich = entries.filter((entry) => entry.userKey.startsWith("fiona") && entry.notices.length === 0).sort((a, b) => lines(b) - lines(a))[0];
    const forRole = entries.find((entry) => entry.notices.includes("ai-not-for-role") && lines(entry) > 3);
    const shortened = entries.find((entry) => entry.notices.includes("pack-shortened"));
    // The empty pack is a case of the non-default filter, so it is looked for among all filter cases.
    const empty = briefingKey().entries.find((entry) => entry.subjectKind !== "meeting" && entry.access === "ok" && lines(entry) === 0);
    expect(Object.entries({ rich, forRole, shortened, empty }).filter(([, entry]) => entry === undefined).map(([name]) => name), "entries not found in the key").toEqual([]);
    expect(counted("entries chosen", 4)).toBe(4);

    const record = async (entry: KeyEntry) => {
      const reply = await generate(system, await tokenOf(system, entry.userKey), entry);
      expect(reply.status, entry.subjectKey).toBe(200);
      return packOf(reply);
    };
    const replies = { rich: await record(rich), forRole: await record(forRole!), shortened: await record(shortened!), empty: await record(empty!) };
    mkdirSync("tests/fixtures/briefing-web", { recursive: true });
    writeFileSync("tests/fixtures/briefing-web/replies.json", `${JSON.stringify(replies, null, 2)}\n`);
  }, 300_000);
});
