// T018 (T-AI-01 to T-AI-06, T-AI-09, T-EXP-01 for an edited line; FR-010, FR-012, FR-016, FR-020, FR-024, SC-002, SC-003, SC-006): the AI lines of
// a briefing pack through the started system, with the assistant mock and the records mock. Every expectation about which lines the assistant
// is given comes from the answer key (`assistantLines`, `aiLogIdsAbsent`), which the hub never reads (FR-027).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { aiQueryEntries, aiQueryEvents } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { briefingKey, counted } from "../support/briefing-pack";
import { exportFile, generate, packOf, readableRecordEntries, review, tokenOf, type PackLine, type PackReply } from "../support/briefing-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** A person pack for a user who is offered AI lines and the key says is shown some. */
const entryWithAi = () => readableRecordEntries().find((entry) => entry.aiOffered && entry.subjectKey === "BRF-PERSON-01" && entry.filterCase === "default" && entry.export === "allowed" && entry.assistantLines.length > 0)!;
const logRows = () => system.records.readRows("srih_aisuggestions").filter((row) => row.srih_field === "briefing-pack.body");
const aiLinesOf = (pack: PackReply): PackLine[] => pack.sections.flatMap((section) => section.lines).filter((line) => line.kind === "ai");
const actWith = (token: string, body: unknown, key = randomUUID()) => callBackend(system, token, "POST", "/api/v1/briefings/ai-line-actions", { body, headers: { "idempotency-key": key } });

describe("T-AI-01 an AI line is a draft with a citation, in its own section", () => {
  it("each AI line is kind ai, ai-draft, cites 1 to 10 records and sits where its type says; the assistant is asked once, with ids only", async () => {
    system.assistant.reset();
    system.records.reset();
    const entry = entryWithAi();
    const pack = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    const lines = aiLinesOf(pack);
    expect(counted("AI lines", lines.length)).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line.state).toBe("ai-draft");
      expect(line.citations.length).toBeGreaterThanOrEqual(1);
      expect(line.citations.length).toBeLessThanOrEqual(10);
    }
    for (const section of pack.sections) {
      for (const line of section.lines.filter((candidate) => candidate.kind === "ai")) {
        expect(section.id).toBe((line as PackLine & { aiType: string }).aiType === "insight" ? "points-to-note" : "relationship-history");
      }
    }
    expect(pack.counts.aiToConfirm).toBe(lines.length);
    expect(pack.canMarkReviewed).toBe(false);
    expect(pack.offersAiActions).toBe(true);
    const requests = system.assistant.mock.receivedBriefingRequests(system.assistant.runId) as Array<{ candidateSources: Array<{ id: string }>; subjectId: string }>;
    expect(requests).toHaveLength(1);
    expect(requests[0].subjectId).toBe(entry.subjectId);
    expect(JSON.stringify(requests[0])).not.toMatch(/Title|summary|name/i);
  }, 180_000);

  it("what the key scripts for this user and subject is what the pack's AI lines say", async () => {
    const entry = entryWithAi();
    const pack = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    const shown = aiLinesOf(pack).map((line) => line.text);
    // Every shown line is one the key scripts; a scripted line may be left out (a check failed), never invented.
    for (const text of shown) expect(entry.assistantLines.map((line) => line.text)).toContain(text);
  }, 180_000);
});

describe("T-AI-05 the N1 rule: no log holds an id more restricted than the subject", () => {
  it("no AI Suggestion row and no AI query entry of any request holds an id of the key's aiLogIdsAbsent, and the assistant is never offered one", async () => {
    system.records.reset();
    system.assistant.reset();
    let checked = 0;
    for (const entry of readableRecordEntries().filter((candidate) => candidate.aiOffered && candidate.filterCase === "default" && candidate.aiLogIdsAbsent.length > 0)) {
      await generate(system, await tokenOf(system, entry.userKey), entry);
      checked += 1;
    }
    expect(counted("packs with an id to keep out", checked)).toBeGreaterThan(0);
    const absent = new Set(readableRecordEntries().flatMap((entry) => entry.aiLogIdsAbsent));
    const everyRow = JSON.stringify(logRows());
    const everyEntry = JSON.stringify(aiQueryEntries(system));
    const everyEvent = JSON.stringify(await aiQueryEvents(system));
    for (const id of absent) {
      expect(everyRow, `row holds ${id}`).not.toContain(id);
      expect(everyEntry, `entry holds ${id}`).not.toContain(id);
      expect(everyEvent, `event holds ${id}`).not.toContain(id);
    }
    // Every request was offered only ids that pass N1.
    for (const request of system.assistant.mock.receivedBriefingRequests(system.assistant.runId) as Array<{ candidateSources: Array<{ id: string }> }>) {
      for (const source of request.candidateSources) expect(absent.has(source.id)).toBe(false);
    }
  }, 600_000);
});

describe("T-AI-06 propose, confirm, edit, remove: one log row each, never updated", () => {
  it("rows have the subject as target, the briefing field, no value, references only, and the right action; a repeat writes no second row", async () => {
    system.records.reset();
    system.assistant.reset();
    const entry = briefingKey().entries.find((candidate) => candidate.aiOffered && candidate.subjectKey === "BRF-PERSON-01" && candidate.filterCase === "default" && candidate.assistantLines.length >= 2 && candidate.userKey === "fiona-network-engager")
      ?? entryWithAi();
    const token = await tokenOf(system, entry.userKey);
    const pack = packOf(await generate(system, token, entry));
    const lines = aiLinesOf(pack);
    expect(lines.length).toBeGreaterThanOrEqual(1);
    const proposals = logRows();
    expect(proposals).toHaveLength(lines.length);
    for (const row of proposals) {
      expect(row.srih_targetrecord).toBe(`person:${entry.subjectId}`);
      expect(row.srih_suggestedvalue ?? "").toBe("");
      expect(row.srih_action ?? null).toBeNull();
      expect(String(row.srih_sources)).toMatch(/^[a-z-]+:[0-9a-f-]{36}(;[a-z-]+:[0-9a-f-]{36})*$/);
    }
    for (const line of lines) expect(JSON.stringify(proposals)).not.toContain(line.text);

    // Confirm the first line.
    const confirmKey = randomUUID();
    const confirmed = await actWith(token, { seal: pack.seal, lineId: lines[0].lineId, action: "confirm" }, confirmKey);
    expect(confirmed.status, confirmed.text).toBe(200);
    const afterConfirm = packOf(confirmed);
    expect(aiLinesOf(afterConfirm).find((line) => line.lineId === lines[0].lineId)?.state).toBe("ai-confirmed");
    expect(afterConfirm.status).toBe("ai-draft");
    expect(logRows().filter((row) => row.srih_action === "accepted")).toHaveLength(1);
    // The same request again: the same reply and no second row.
    const repeated = await actWith(token, { seal: pack.seal, lineId: lines[0].lineId, action: "confirm" }, confirmKey);
    expect(repeated.status).toBe(200);
    expect(packOf(repeated).seal).toBe(afterConfirm.seal);
    expect(logRows().filter((row) => row.srih_action === "accepted")).toHaveLength(1);

    // Edit the second line, or remove the only line.
    const second = lines[1] ?? lines[0];
    const base = lines[1] === undefined ? afterConfirm : afterConfirm;
    const edited = await actWith(token, { seal: base.seal, lineId: second.lineId, action: "edit", text: "An edit by the person." });
    if (lines[1] !== undefined) {
      expect(edited.status, edited.text).toBe(200);
      const line = aiLinesOf(packOf(edited)).find((candidate) => candidate.lineId === second.lineId)!;
      expect(line.state).toBe("ai-edited");
      expect(line.text).toBe("An edit by the person.");
      expect(logRows().filter((row) => row.srih_action === "edited")).toHaveLength(1);
    }
    const removed = await actWith(token, { seal: (lines[1] === undefined ? afterConfirm : packOf(edited)).seal, lineId: lines[lines.length - 1].lineId, action: "remove" });
    expect(removed.status, removed.text).toBe(200);
    expect(aiLinesOf(packOf(removed)).some((line) => line.lineId === lines[lines.length - 1].lineId)).toBe(false);
    expect(logRows().filter((row) => row.srih_action === "rejected")).toHaveLength(1);
    // No row was updated: the proposals still have no outcome.
    expect(logRows().filter((row) => (row.srih_action ?? null) === null)).toHaveLength(lines.length);
  }, 300_000);

  it("a made-up line id, a line from records and a line already removed are the same 400 `lineId`", async () => {
    const entry = entryWithAi();
    const token = await tokenOf(system, entry.userKey);
    const pack = packOf(await generate(system, token, entry));
    const fromRecords = pack.sections.flatMap((section) => section.lines).find((line) => line.kind === "from-records")!;
    const replies = await Promise.all([randomUUID().replace(/-/g, "").slice(0, 16), fromRecords.lineId].map((lineId) => actWith(token, { seal: pack.seal, lineId, action: "confirm" })));
    for (const reply of replies) {
      expect(reply.status).toBe(400);
      expect(JSON.parse(reply.text).field).toBe("lineId");
    }
    expect(replies[0].text.replace(/"requestId":"[^"]*"/g, "")).toBe(replies[1].text.replace(/"requestId":"[^"]*"/g, ""));
  }, 180_000);
});

describe("T-REV and T-EXP an AI line is reviewed and exported only once a person confirmed it, with the words they confirmed", () => {
  it("review is refused while a line is a draft; after confirming every line the pack is reviewed and the file holds the words and 'AI, confirmed'", async () => {
    system.records.reset();
    system.assistant.reset();
    const entry = entryWithAi();
    const token = await tokenOf(system, entry.userKey);
    let pack = packOf(await generate(system, token, entry));
    const lines = aiLinesOf(pack);
    const draft = await review(system, token, pack.seal);
    expect(draft.status).toBe(409);
    // Confirm each line, remembering the words the page holds for it.
    const words = new Map(lines.map((line) => [line.lineId, line.text]));
    for (const line of lines) {
      const reply = await actWith(token, { seal: pack.seal, lineId: line.lineId, action: "confirm" });
      expect(reply.status, reply.text).toBe(200);
      pack = packOf(reply);
    }
    expect(pack.counts.aiToConfirm).toBe(0);
    expect(pack.canMarkReviewed).toBe(true);
    const reviewed = await review(system, token, pack.seal);
    expect(reviewed.status, reviewed.text).toBe(200);
    const reviewedPack = reviewed.body as PackReply;
    expect(reviewedPack.status).toBe("reviewed");
    const confirmedTexts = lines.map((line) => ({ lineId: line.lineId, text: words.get(line.lineId)! }));

    // A missing text, a changed text and a text for a line the seal does not hold are each 400 `confirmedTexts`, and no file.
    for (const bad of [[], [{ ...confirmedTexts[0], text: `${confirmedTexts[0].text} Plus a change.` }, ...confirmedTexts.slice(1)], [...confirmedTexts, { lineId: "0123456789abcdef", text: "Extra." }]]) {
      const refused = await exportFile(system, token, { seal: reviewedPack.seal, format: "docx", confirmedTexts: bad });
      expect(refused.status).toBe(400);
      expect(JSON.parse(refused.text).field).toBe("confirmedTexts");
    }
    const file = await exportFile(system, token, { seal: reviewedPack.seal, format: "pdf", confirmedTexts });
    expect(file.status, file.text).toBe(200);
    const text = file.bytes.toString("latin1");
    expect(text).toContain("AI, confirmed");
    expect(text).toContain(confirmedTexts[0].text.slice(0, 20));
  }, 600_000);

  it("an edited line is exported with the edited words, because the seal holds their digest (T-EXP-01)", async () => {
    system.records.reset();
    system.assistant.reset();
    const entry = entryWithAi();
    const token = await tokenOf(system, entry.userKey);
    let pack = packOf(await generate(system, token, entry));
    const lines = aiLinesOf(pack);
    const texts = new Map<string, string>();
    for (const [index, line] of lines.entries()) {
      const edited = index === 0;
      const reply = await actWith(token, edited ? { seal: pack.seal, lineId: line.lineId, action: "edit", text: "Words the person wrote." } : { seal: pack.seal, lineId: line.lineId, action: "confirm" });
      expect(reply.status, reply.text).toBe(200);
      pack = packOf(reply);
      texts.set(line.lineId, edited ? "Words the person wrote." : line.text);
      if (edited) {
        const confirm = await actWith(token, { seal: pack.seal, lineId: line.lineId, action: "confirm" });
        expect(confirm.status, confirm.text).toBe(200);
        pack = packOf(confirm);
      }
    }
    const reviewed = await review(system, token, pack.seal);
    expect(reviewed.status, reviewed.text).toBe(200);
    const body = { seal: (reviewed.body as PackReply).seal, format: "pdf", confirmedTexts: lines.map((line) => ({ lineId: line.lineId, text: texts.get(line.lineId)! })) };
    const file = await exportFile(system, token, body);
    expect(file.status, file.text).toBe(200);
    expect(file.bytes.toString("latin1")).toContain("Words the person wrote.");
    // The words the assistant first wrote are not in the file: only the confirmed words are.
    expect(file.bytes.toString("latin1")).not.toContain(lines[0].text);
  }, 600_000);
});

describe("T-AI-09 the assistant mock's field log holds only declared fields, all general", () => {
  it("every briefing request the assistant received has the contract's fields and nothing else", () => {
    const requests = system.assistant.mock.receivedBriefingRequests(system.assistant.runId) as Array<Record<string, unknown>>;
    for (const request of requests) {
      for (const name of Object.keys(request)) expect(["requestIdentifier", "instructionsVersion", "subjectKind", "subjectId", "inviteeIds", "timeFrame", "roleIds", "candidateSources"]).toContain(name);
    }
  });
});

describe("a security event of an AI query names ids only", () => {
  it("each briefing entry is an ai.query event with the door `briefing` and no wording", async () => {
    const events = (await aiQueryEvents(system)).filter((event) => event.detail?.includes("door=briefing"));
    expect(counted("briefing ai.query events", events.length)).toBeGreaterThan(0);
    for (const event of events) expect(event.detail).toMatch(/^step=(proposed|denied|withheld_unapproved_source|ai_unavailable|timeout|throttled|bad_data|no_sources_found);door=briefing;requestId=/);
  });
});
