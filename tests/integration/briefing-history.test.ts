// T012 (T-HIST-01 part; FR-008, FR-037, BRU-004): while no AI line is shown, Relationship history is built from records: the first and
// the latest contact and a count by type, each counted after access filtering. "None recorded" only when no interaction is visible.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { counted } from "../support/briefing-pack";
import { generate, inRunDays, packOf, readableRecordEntries, replySourcesOf, tokenOf, type PackReply } from "../support/briefing-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
const personEntries = () => readableRecordEntries().filter((entry) => entry.subjectKind === "person");

beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-HIST-01 Relationship history from records", () => {
  it("each person pack has the first contact, the latest contact and a count for each type, as the key says", async () => {
    let checked = 0;
    for (const entry of personEntries()) {
      const pack: PackReply = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
      const history = pack.sections.find((section) => section.id === "relationship-history")!;
      // The Executive has no AI line at all; every other user has none while the interim gate is shut (DEC-F030-03).
      const reading = entry.relationshipHistory.fromRecordsByCause[entry.aiOffered ? "assistant-down" : "executive"];
      if (reading.first === null) {
        expect(history.noneRecorded, `${entry.userKey} ${entry.subjectKey}`).toBe(true);
        continue;
      }
      const texts = history.lines.map((line) => line.text);
      expect(texts[0], "first contact").toContain(inRunDays(system, reading.first.date));
      expect(texts[1], "latest contact").toContain(inRunDays(system, reading.latest!.date));
      const counts = texts.slice(2).map((text) => text.match(/^(\d+) (\S+) interaction/));
      expect(counts.every((match) => match !== null), `${entry.userKey} count lines: ${texts.slice(2).join(" | ")}`).toBe(true);
      expect(Object.fromEntries(counts.map((match) => [match![2], Number(match![1])]))).toEqual(reading.countsByType);
      expect(replySourcesOf(history)[0]).toEqual([reading.first.id]);
      expect(replySourcesOf(history)[1]).toEqual([reading.latest!.id]);
      checked += 1;
    }
    expect(counted("history packs checked", checked)).toBeGreaterThan(3);
  }, 300_000);

  it("two users with different visibility get different counts, each counted after access filtering", async () => {
    const byUser = new Map<string, number>();
    for (const entry of personEntries().filter((candidate) => candidate.subjectKey === "BRF-PERSON-01" && candidate.filterCase === "default")) {
      const pack = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
      byUser.set(entry.userKey, pack.sections.find((section) => section.id === "recent-interactions")!.lines.length);
    }
    expect(byUser.get("satoshi-executive")).toBeGreaterThan(byUser.get("fiona-network-engager")!);
  });
});
