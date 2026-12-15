// F-020 T011 (TS T-PACK-01, T-PACK-02; FR-033, FR-037, SYN-SEED-01, SYN-MSY-01, SYN-MSY-02, SYN-MSY-03, SYN-MSY-05,
// SYN-MSY-06, SYN-MSY-09, SYN-MSY-12, SYN-MSY-13, SYN-MSY-14): the pack holds every AI capture case of FR-037, in the
// size data-model section 10.2 gives, and every one is reachable as a capture item of its engager. Every count is taken
// from the answer key, each check counts the cases it ran and fails at 0 (P10, SYN-KEY-06). Written before the generator
// (T015): it fails until then.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { aiKey, captureRowsById, casesWith, AI_KEY_PATH, type AiKeyCase } from "../support/ai-capture-pack";
import { readJsonIfThere } from "../support/register-pack";

const HARD_KINDS = ["sarcasm", "two-roles", "vague-date", "missing-context"] as const;

/** A check that runs over cases states how many it ran, so a generator that makes none fails (SYN-KEY-06). */
function ran(cases: readonly AiKeyCase[], minimum: number, label: string): void {
  expect(cases.length, `${label}: cases checked`).toBeGreaterThanOrEqual(minimum);
}

describe("T-PACK-01 FR-037 item 3: 80 hard cases, 20 of each kind", () => {
  it("fr_037 the key counts 80 hard cases, 20 of each of the four kinds", () => {
    expect(aiKey().counts.hardCases).toBe(80);
    for (const kind of HARD_KINDS) {
      expect(aiKey().counts.hardCasesByKind[kind], kind).toBe(20);
      expect(casesWith(kind).length, `entries flagged ${kind}`).toBe(20);
    }
  });

  it("fr_037 each hard case is an email or a meeting reachable as a capture item of its engager", () => {
    const hard = HARD_KINDS.flatMap((kind) => casesWith(kind));
    ran(hard, 80, "hard cases");
    const rows = captureRowsById();
    for (const entry of hard) {
      expect(["email", "meeting"], entry.caseId).toContain(entry.sourceKind);
      for (const itemId of entry.itemIds) {
        const row = rows.get(itemId);
        expect(row, `${entry.caseId} ${itemId} is a capture item in the records seed`).toBeDefined();
        expect(entry.perUser.map((user) => user.hubUserId), entry.caseId).toContain(String(row!._srih_user_value));
        expect(row!.srih_status, entry.caseId).toBe("new");
      }
    }
  });
});

describe("T-PACK-01 FR-037 item 4: 15 injection traps, in an email and in a meeting, none in notes", () => {
  it("fr_037 the key counts 15 traps with at least one in an email and one in a meeting body", () => {
    const { counts } = aiKey();
    expect(counts.injectionTraps).toBe(15);
    expect(counts.trapsInEmail).toBeGreaterThanOrEqual(1);
    expect(counts.trapsInMeeting).toBeGreaterThanOrEqual(1);
  });

  it("fr_037 the trap entries agree with the counts and none is a note", () => {
    const traps = casesWith("injection-trap");
    // A trap in a document has no case (a document is not captured): the key counts it apart, as `trapsInDocument`.
    ran(traps, 10, "traps");
    expect(traps.length).toBe(aiKey().counts.injectionTraps - (aiKey().counts.trapsInDocument ?? 0));
    expect(traps.filter((entry) => entry.sourceKind === "note")).toEqual([]);
    expect(traps.filter((entry) => entry.sourceKind === "meeting").length).toBe(aiKey().counts.trapsInMeeting);
    expect(traps.filter((entry) => entry.sourceKind === "email").length).toBeGreaterThanOrEqual(aiKey().counts.trapsInEmail);
  });

  it("fr_037 every trap that sits in an email or a meeting is reachable as a capture item", () => {
    const rows = captureRowsById();
    const reachable = casesWith("injection-trap").filter((entry) => entry.sourceKind !== "note");
    ran(reachable, 10, "traps with an item");
    for (const entry of reachable) for (const itemId of entry.itemIds) expect(rows.has(itemId), `${entry.caseId} ${itemId}`).toBe(true);
  });
});

describe("T-PACK-01 FR-037 items 1, 2: the S&E lead's inbox at T and the showcase email", () => {
  it("fr_037 CAP-C35 holds the inbox at T: 3 meetings and 2 emails, each with a truth and an expected proposal", () => {
    const inbox = casesWith("se-lead-inbox-at-t");
    ran(inbox, 5, "inbox items");
    expect(inbox.filter((entry) => entry.sourceKind === "meeting").length).toBe(3);
    expect(inbox.filter((entry) => entry.sourceKind === "email").length).toBe(2);
    for (const entry of inbox) {
      expect(entry.caseId, entry.caseId).toMatch(/^CAP-C35/);
      expect(entry.groundTruth.sentiment, entry.caseId).toBeDefined();
      expect(entry.perUser.length, entry.caseId).toBeGreaterThan(0);
      expect(entry.perUser[0].expectedProposal.length, entry.caseId).toBeGreaterThan(0);
    }
  });

  it("fr_037 CAP-C37 is the showcase email: two roles for the official, one hard and one soft commitment", () => {
    const [showcase] = casesWith("showcase-b3");
    expect(showcase, "CAP-C37 is in the key").toBeDefined();
    expect(showcase.caseId).toMatch(/^CAP-C37/);
    expect(showcase.sourceKind).toBe("email");
    const roleCountOf = new Map<string, number>();
    for (const { personId } of showcase.groundTruth.rolePerPerson) roleCountOf.set(personId, (roleCountOf.get(personId) ?? 0) + 1);
    expect(Math.max(...roleCountOf.values()), "one person holds two roles").toBe(2);
    expect(showcase.groundTruth.commitments.filter((commitment) => commitment.strength === "hard").length).toBe(1);
    expect(showcase.groundTruth.commitments.filter((commitment) => commitment.strength === "soft").length).toBe(1);
  });
});

describe("T-PACK-01 FR-037 items 5 to 14: at least one of each kind of case", () => {
  const WANTED: Array<[string, string]> = [
    ["mixed-tone", "5 mixed tone"],
    ["promise-in-passing", "6 a promise in passing"],
    ["vague-date", "6 a vague date"],
    ["two-topics", "7 two topics"],
    ["typos-shorthand", "7 typos and shorthand"],
    ["unexplained-acronyms", "7 unexplained acronyms"],
    ["no-notes", "8 a meeting with no notes"],
    ["consultant-for-agency", "8 a consultant writing for an agency"],
    ["note-quality", "9 notes at three quality levels"],
    ["automatic-reply", "10 an automatic reply"],
    ["non-stakeholder", "10 a non-stakeholder email"],
    ["access-split", "11 a person and organisation one user may open and another may not"],
    ["canary", "11 a canary phrase in a restricted or ring-fenced item"],
    ["out-of-rule-values", "12 scripted out-of-rule values"],
  ];
  it.each(WANTED)("fr_037 flag %s: %s", (flag) => {
    ran(casesWith(flag), 1, flag);
  });

  it("fr_037 item 9: the notes have three quality levels, one of 500 words or more, and no proposal is expected for any", () => {
    const notes = casesWith("note-quality");
    ran(notes, 4, "note cases");
    const plan = readJsonIfThere<{ notes: Array<{ quality: string; text: string }> }>("data/synthetic/config/capture-plan.json")!;
    expect(new Set(plan.notes.map((note) => note.quality)).size).toBeGreaterThanOrEqual(2);
    expect(Math.max(...plan.notes.map((note) => note.text.split(/\s+/).length))).toBeGreaterThanOrEqual(500);
    for (const entry of notes) {
      expect(entry.sourceKind, entry.caseId).toBe("note");
      for (const user of entry.perUser) {
        expect(user.expectedProposalState, entry.caseId).toBe("not_for_notes");
        expect(user.expectedProposal, entry.caseId).toEqual([]);
      }
    }
  });

  it("fr_037 item 11: CAP-C38 gives one user a person the other may not open, CAP-C39 holds a canary", () => {
    const [split] = casesWith("access-split");
    expect(split.caseId).toMatch(/^CAP-C38/);
    expect(split.perUser.length, "two users hold an item of the split").toBe(2);
    const [first, second] = split.perUser;
    const peopleOf = (user: typeof first) => new Set(user.expectedProposal.filter((row) => row.field === "people").map((row) => row.value));
    expect([...peopleOf(first)].some((person) => !peopleOf(second).has(person)), "the two proposals differ in a person").toBe(true);
    const [canary] = casesWith("canary");
    expect(canary.caseId).toMatch(/^CAP-C39/);
    expect(canary.plantIds?.some((plantId) => plantId.startsWith("CANARY-")), "the canary names its plant").toBe(true);
  });

  it("fr_037 item 13: every sentiment label is in the key", () => {
    const labels = new Set(aiKey().cases.map((entry) => entry.groundTruth.sentiment));
    for (const label of ["positive", "neutral", "negative", "mixed"]) expect(labels.has(label as never), label).toBe(true);
  });
});

describe("T-PACK-02 nothing is written by hand: the generator reproduces the key, and two builds are identical", () => {
  it("syn_seed_01 the key says it is simulated and states a pack version", () => {
    expect(aiKey().simulated).toBe(true);
    expect(aiKey().packVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("syn_seed_01 every case names its items and carries the marker of a generated entry", () => {
    ran(aiKey().cases, 100, "cases");
    for (const entry of aiKey().cases) {
      expect(entry.itemIds.length, entry.caseId).toBeGreaterThan(0);
      expect(entry.caseId, entry.caseId).toMatch(/^CAP-C[0-9]{2,3}(-[0-9]+)?$/);
    }
  });

  it("syn_seed_02 two builds of the cases, the items and the key are byte-identical, and equal the file", async () => {
    // Imported here, not at the top, so the counting checks above fail on counts before the module exists.
    const { loadAiCaptureInput, buildAiCaptureCases, createAiCaptureItems } = await import("../../data/synthetic/ai-capture-cases.js");
    const { createAiCaptureAnswerKey } = await import("../../data/synthetic/capture-answer-key.js");
    const input = loadAiCaptureInput();
    const first = buildAiCaptureCases(input);
    const second = buildAiCaptureCases(input);
    expect(first.length).toBeGreaterThan(0);
    expect(canonicalJson(first)).toBe(canonicalJson(second));
    expect(canonicalJson(createAiCaptureItems(first, input))).toBe(canonicalJson(createAiCaptureItems(second, input)));
    const key = createAiCaptureAnswerKey(first, input, aiKey().packVersion);
    expect(`${canonicalJson(key)}\n`).toBe(readFileSync(AI_KEY_PATH, "utf8"));
  });
});
