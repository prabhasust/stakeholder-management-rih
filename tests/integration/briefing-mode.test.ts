// T024 (T-MODE-01, T-MODE-02, T-HIST-01 causes ai-off and mode-off; FR-023, FR-037, FS-AIG-01, FS-AIG-02, FS-AIG-06, US6-s1, US6-s2, US6-s4):
// with the AI switch off, or the mode of `briefing-pack.body` off, the pack is made from records alone, says so, sends nothing to the
// assistant, and is reviewed and exported as usual. `auto` is refused for the briefing field as for every field.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { callHub } from "../helpers/assistant-ask";
import { U4 as HUB_ADMINISTRATOR } from "../helpers/assistant-key";
import { setAiSwitch } from "../helpers/ai-capture-door";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { exportFile, generate, packOf, readableRecordEntries, review, tokenOf, type PackReply } from "../support/briefing-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); system.assistant.reset(); });

const MODE_ROUTE = "/api/v1/ai/field-modes/briefing-pack/body";
const offered = () => readableRecordEntries().find((entry) => entry.aiOffered && entry.filterCase === "default" && entry.subjectKind === "person" && entry.export === "allowed" && entry.sections.some((section) => section.lines.length > 0))!;

async function setMode(mode: string): Promise<number> {
  return (await callHub(system, "PUT", MODE_ROUTE, await system.tokenFor(HUB_ADMINISTRATOR), { mode })).status;
}

async function expectRecordsOnly(): Promise<void> {
  const entry = offered();
  const token = await tokenOf(system, entry.userKey);
  const made = packOf(await generate(system, token, entry));
  expect(made.notices).toContain("ai-switched-off");
  expect(made.notices).not.toContain("ai-unavailable");
  expect(made.counts.aiToConfirm).toBe(0);
  expect(made.sections.flatMap((section) => section.lines).every((line) => line.kind === "from-records")).toBe(true);
  expect(system.assistant.mock.fieldLog(system.assistant.runId).filter((call) => JSON.stringify(call).includes("briefing"))).toEqual([]);
  // A pack with no AI line is reviewed and exported as in Story 5.
  const reviewed = await review(system, token, made.seal);
  expect(reviewed.status).toBe(200);
  const file = await exportFile(system, token, { seal: (reviewed.body as PackReply).seal, format: "pdf", confirmedTexts: [] });
  expect(file.status).toBe(200);
}

describe("T-MODE-01 the AI switch and the briefing mode", () => {
  it("with ai.enabled false: notice ai-switched-off, records only, nothing sent to the assistant, review and export work", async () => {
    expect((await setAiSwitch(system, false)).status).toBe(200);
    await expectRecordsOnly();
  }, 180_000);

  it("with the mode of briefing-pack.body off: the same", async () => {
    expect((await setAiSwitch(system, true)).status).toBe(200);
    expect(await setMode("off")).toBe(200);
    await expectRecordsOnly();
  }, 180_000);

  it("with both on, a user offered AI lines is asked for them once: the assistant is called and the pack holds AI lines to confirm", async () => {
    expect((await setAiSwitch(system, true)).status).toBe(200);
    expect(await setMode("suggest")).toBe(200);
    const entry = offered();
    const made = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    expect(made.notices).not.toContain("ai-switched-off");
    expect(made.notices).not.toContain("ai-unavailable");
    expect(made.sections.flatMap((section) => section.lines).some((line) => line.kind === "ai")).toBe(true);
    expect(made.counts.aiToConfirm).toBeGreaterThan(0);
    expect(made.offersAiActions).toBe(true);
    expect(system.assistant.mock.fieldLog(system.assistant.runId).filter((call) => JSON.stringify(call).includes("briefing")).length).toBe(1);
  }, 180_000);

  it("the Executive, who is never offered AI lines, is told so whatever the switch says", async () => {
    expect((await setAiSwitch(system, false)).status).toBe(200);
    const entry = readableRecordEntries().find((candidate) => candidate.userKey === "satoshi-executive")!;
    const made = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    expect(made.notices).toContain("ai-not-for-role");
    expect(made.notices).not.toContain("ai-switched-off");
  }, 180_000);
});

describe("T-MODE-02 `auto` is refused for the briefing field as for every field", () => {
  it("F-019's field-mode route answers 422 for auto and changes nothing", async () => {
    const before = await callHub(system, "GET", MODE_ROUTE, await system.tokenFor(HUB_ADMINISTRATOR));
    expect((await callHub(system, "PUT", MODE_ROUTE, await system.tokenFor(HUB_ADMINISTRATOR), { mode: "auto" })).status).toBe(422);
    const after = await callHub(system, "GET", MODE_ROUTE, await system.tokenFor(HUB_ADMINISTRATOR));
    expect(after.json().mode).toBe(before.json().mode);
  }, 120_000);
});
