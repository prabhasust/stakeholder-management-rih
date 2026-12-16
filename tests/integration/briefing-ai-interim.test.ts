// T012 (T-GATE-01; FR-023, FR-032, NFR-UX-10, DEC-F030-03, DEC-F030-16): while the AI lines are blocked, generate sends nothing to the
// assistant and tells a user who would have been offered them that AI suggestions are not available in briefing packs for now.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey, counted } from "../support/briefing-pack";
import { generate, packOf, readableRecordEntries, tokenOf } from "../support/briefing-doors";
import { BRIEFING_MESSAGES } from "../../services/bff/src/briefings/briefing-messages";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-GATE-01 the interim gate", () => {
  it("generate sends nothing to the assistant, for any user and subject", async () => {
    system.assistant.reset();
    let generated = 0;
    for (const entry of readableRecordEntries().filter((candidate) => candidate.filterCase === "default")) {
      expect((await generate(system, await tokenOf(system, entry.userKey), entry)).status).toBe(200);
      generated += 1;
    }
    expect(counted("packs generated", generated)).toBeGreaterThan(10);
    const briefingCalls = system.assistant.mock.fieldLog(system.assistant.runId).filter((call) => JSON.stringify(call).includes("proposeBriefingLines") || JSON.stringify(call).includes("briefing"));
    expect(briefingCalls).toEqual([]);
  }, 300_000);

  it("a user who would be offered AI lines gets the notice ai-unavailable and a plain message with no 'try again'", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.aiOffered && candidate.access === "ok" && candidate.subjectKind === "person")!;
    const pack = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    expect(pack.notices).toContain("ai-unavailable");
    expect(pack.offersAiActions).toBe(false);
    expect(pack.counts.aiToConfirm).toBe(0);
  });

  it("the message for it says plainly that AI suggestions are not available in briefing packs for now, with no retry wording (DEC-F030-16)", () => {
    const message = BRIEFING_MESSAGES["ai-unavailable"];
    expect(message).toMatch(/AI suggestions are not available in briefing packs for now/i);
    expect(message).not.toMatch(/try again|retry|later/i);
  });

  it("the Executive, who is never offered AI lines, gets ai-not-for-role and not ai-unavailable", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.userKey === "satoshi-executive" && candidate.access === "ok")!;
    const pack = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    expect(pack.notices).toContain("ai-not-for-role");
    expect(pack.notices).not.toContain("ai-unavailable");
  });
});
