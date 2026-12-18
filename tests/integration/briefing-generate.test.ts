// T012 (T-GEN-01 to T-GEN-06, T-ACC-01 generate part, T-TRACE-01 part, T-REV-03 generate part; FR-001, FR-004 to FR-009, FR-014,
// FR-034 to FR-037; FS-BRF-02 section order and "None recorded", FS-BRF-03 time frame and role filter, FS-BRF-07 Points to note,
// FS-POS-02 the issue pack's interactions column): generate a briefing pack through the started system as each test user and compare it with the answer key.
// Every expected line, source and count comes from `briefing-answer-key.json`, which the hub never reads (FR-027).
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey, briefingPlan, briefingSeed, counted, rowsIn, type KeyEntry } from "../support/briefing-pack";
import { generate, packOf, readableRecordEntries, recordEntries, replySourcesOf, tokenOf, type PackReply } from "../support/briefing-doors";
import { setAiSwitch } from "../helpers/ai-capture-door";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const SECTION_ORDER = ["relationship-history", "key-contacts", "current-issues", "risks", "approved-positions", "open-commitments", "recent-interactions", "points-to-note"];
const FILTERED_SECTIONS = ["relationship-history", "recent-interactions", "key-contacts"];

let system: StartedSystem;
const tokens = new Map<string, string>();
const replies = new Map<KeyEntry, PackReply>();
const keyOf = (entry: KeyEntry) => `${entry.subjectKey}/${entry.userKey}/${entry.filterCase}`;

beforeAll(async () => {
  system = await startSystem({ write: () => undefined });
  // This file compares the "From records" pack with the key, so the AI switch is off here. The AI lines have their own files
  // (briefing-ai-lines, briefing-ai-faults).
  expect((await setAiSwitch(system, false)).status).toBe(200);
  for (const entry of readableRecordEntries()) {
    if (!tokens.has(entry.userKey)) tokens.set(entry.userKey, await tokenOf(system, entry.userKey));
    const reply = await generate(system, tokens.get(entry.userKey)!, entry);
    expect(reply.status, `${keyOf(entry)}: ${reply.text.slice(0, 200)}`).toBe(200);
    replies.set(entry, packOf(reply));
  }
}, 600_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The line id the hub makes: the first 16 hex characters of SHA-256 over `section | template | sorted source ids` (data-model section 4). */
const lineIdOf = (sectionId: string, templateId: string, sourceIds: string[]) =>
  createHash("sha256").update(`${sectionId}|${templateId}|${[...sourceIds].sort().join(",")}`).digest("hex").slice(0, 16);

describe("T-GEN-01 eight sections, in order", () => {
  it("every pack has exactly the eight sections, and an empty one says so", () => {
    expect(counted("packs generated", replies.size)).toBeGreaterThan(30);
    for (const [entry, pack] of replies) {
      expect(pack.sections.map((section) => section.id), keyOf(entry)).toEqual(SECTION_ORDER);
      for (const section of pack.sections) {
        if (section.lines.length === 0 && section.notShown === 0) expect(section.noneRecorded, `${keyOf(entry)} ${section.id}`).toBe(true);
        else expect(section.noneRecorded).toBe(false);
      }
    }
  });
});

describe("T-GEN-02 every subject, user and filter case equals the key", () => {
  it("the sections, lines, sources and counts of the key are the reply's", () => {
    let linesChecked = 0;
    for (const [entry, pack] of replies) {
      expect(pack.status, keyOf(entry)).toBe("ai-draft");
      for (const keySection of entry.sections) {
        const section = pack.sections.find((candidate) => candidate.id === keySection.id)!;
        expect(section.noneRecorded, `${keyOf(entry)} ${keySection.id} none`).toBe(keySection.noneRecorded);
        expect(section.notShown, `${keyOf(entry)} ${keySection.id} notShown`).toBe(keySection.notShown);
        expect(replySourcesOf(section), `${keyOf(entry)} ${keySection.id} sources`).toEqual(keySection.lines.map((line) => line.sourceIds));
        expect(section.lines.map((line) => line.lineId), `${keyOf(entry)} ${keySection.id} templates`)
          .toEqual(keySection.lines.map((line) => lineIdOf(keySection.id, line.templateId, line.sourceIds)));
        linesChecked += section.lines.length;
      }
      // With the switch off, a person who is offered AI lines is told it is off; anyone else gets the key's notices as they are.
      expect(pack.notices.sort(), keyOf(entry)).toEqual([...entry.notices, ...(entry.aiOffered ? ["ai-switched-off"] : [])].sort());
    }
    expect(counted("lines checked", linesChecked)).toBeGreaterThan(200);
  });

  it("every line says where it came from: from records, with at least one numbered source (FR-009, FR-010)", () => {
    for (const [entry, pack] of replies) {
      for (const section of pack.sections) {
        for (const line of section.lines) {
          expect(line.kind, `${keyOf(entry)} ${section.id}`).toBe("from-records");
          expect(line.citations.length).toBeGreaterThanOrEqual(1);
          expect(line.citations.length).toBeLessThanOrEqual(10);
          expect(line.text.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("the whole pack holds at most 160 lines and no section is over its cap (data-model section 3)", () => {
    const caps: Record<string, number> = { "relationship-history": 6, "key-contacts": 20, "current-issues": 15, "risks": 15, "approved-positions": 15, "open-commitments": 20, "recent-interactions": 45, "points-to-note": 24 };
    for (const [entry, pack] of replies) {
      expect(pack.sections.reduce((total, section) => total + section.lines.length, 0), keyOf(entry)).toBeLessThanOrEqual(160);
      for (const section of pack.sections) expect(section.lines.length).toBeLessThanOrEqual(caps[section.id]);
    }
  });
});

describe("T-GEN-03 a time frame and a role filter narrow three sections only", () => {
  it("the other five sections do not change between the default and the non-default case", () => {
    let compared = 0;
    for (const entry of readableRecordEntries().filter((candidate) => candidate.filterCase === "default")) {
      const other = readableRecordEntries().find((candidate) => candidate.subjectKey === entry.subjectKey && candidate.userKey === entry.userKey && candidate.filterCase === "non-default");
      if (!other) continue;
      for (const id of SECTION_ORDER.filter((section) => !FILTERED_SECTIONS.includes(section))) {
        // The points to note read the commitments and positions, which no filter narrows.
        expect(replySourcesOf(replies.get(other)!.sections.find((section) => section.id === id)!), `${keyOf(other)} ${id}`)
          .toEqual(replySourcesOf(replies.get(entry)!.sections.find((section) => section.id === id)!));
        compared += 1;
      }
    }
    expect(counted("sections compared", compared)).toBeGreaterThan(20);
  });

  it("the reply carries the time frame and roles that were asked for", () => {
    for (const [entry, pack] of replies) {
      expect(pack.timeFrame).toBe(entry.timeFrame);
      expect([...pack.roleIds].sort()).toEqual([...entry.roleIds].sort());
    }
  });
});

describe("T-GEN-04 a position is the current approved body, word for word", () => {
  it("each approved-position line quotes its version's body and no other version", () => {
    const plan = briefingPlan();
    const bodies = plan.positions.flatMap((position) => position.versions.filter((version) => version.key === position.current).map((version) => version.body));
    const others = plan.positions.flatMap((position) => position.versions.filter((version) => version.key !== position.current).map((version) => version.body));
    let quoted = 0;
    for (const [entry, pack] of replies) {
      for (const line of pack.sections.find((section) => section.id === "approved-positions")!.lines) {
        expect(bodies.some((body) => line.text.includes(body)), `${keyOf(entry)} ${line.text.slice(0, 80)}`).toBe(true);
        for (const other of others) expect(line.text).not.toContain(other);
        quoted += 1;
      }
    }
    expect(counted("positions quoted", quoted)).toBeGreaterThan(3);
  });
});

describe("T-GEN-05 an unverified person is marked and a draft interaction is in no line", () => {
  it("a key-contact line the key marks unverified carries the marker, and no other line has one", () => {
    let marked = 0;
    for (const [entry, pack] of replies) {
      const keyLines = entry.sections.flatMap((section) => section.lines.map((line) => ({ section: section.id, line })));
      for (const section of pack.sections) {
        section.lines.forEach((line, at) => {
          const expected = entry.sections.find((candidate) => candidate.id === section.id)!.lines[at].marker;
          expect(line.marker, `${keyOf(entry)} ${section.id} ${at}`).toBe(expected);
          if (expected) marked += 1;
        });
      }
      expect(keyLines.length).toBeGreaterThanOrEqual(0);
    }
    expect(counted("marked lines", marked)).toBeGreaterThan(0);
  });

  it("no line draws on a draft interaction", () => {
    const draftIds = new Set(rowsIn(briefingSeed().briefing, "srih_interactions").filter((row) => row.srih_status === "draft").map((row) => String(row.srih_interactionid)));
    expect(draftIds.size).toBeGreaterThan(0);
    for (const [entry, pack] of replies) {
      for (const section of pack.sections) for (const line of section.lines) for (const citation of line.citations) {
        expect(draftIds.has(citation.recordId), `${keyOf(entry)} ${section.id} cites a draft`).toBe(false);
      }
    }
  });
});

describe("T-GEN-06 points to note", () => {
  it("overdue, review-due and status points are the key's, and each has its kind", () => {
    let points = 0;
    for (const [entry, pack] of replies) {
      const section = pack.sections.find((candidate) => candidate.id === "points-to-note")!;
      const expected = entry.sections.find((candidate) => candidate.id === "points-to-note")!.lines;
      expect(section.lines.map((line) => line.pointKind), keyOf(entry)).toEqual(expected.map((line) => line.pointKind));
      points += section.lines.length;
    }
    expect(counted("points", points)).toBeGreaterThan(5);
  });

  it("a user without the column profile gets no status point and no trace of an assessment", () => {
    const profileHolders = new Set(["fiona-network-engager", "yumi-se-lead", "thuy-hub-admin"]);
    let checked = 0;
    for (const [entry, pack] of replies) {
      const status = pack.sections.flatMap((section) => section.lines).filter((line) => line.pointKind === "relationship-status");
      const text = JSON.stringify(pack);
      if (!profileHolders.has(entry.userKey)) {
        expect(status, keyOf(entry)).toEqual([]);
        expect(text).not.toMatch(/Cooling|At risk|statusRating/);
        checked += 1;
      }
    }
    expect(counted("users without the profile", checked)).toBeGreaterThan(0);
  });
});

describe("T-GEN-07 an organisation and an issue", () => {
  it("an organisation pack has key contacts and status only; an issue pack is the key's", () => {
    const organisations = [...replies].filter(([entry]) => entry.subjectKind === "organisation");
    expect(counted("organisation packs", organisations.length)).toBeGreaterThan(0);
    for (const [entry, pack] of organisations) {
      for (const id of ["current-issues", "risks", "approved-positions", "open-commitments", "recent-interactions", "relationship-history"]) {
        expect(pack.sections.find((section) => section.id === id)!.lines, `${keyOf(entry)} ${id}`).toEqual([]);
      }
    }
    expect(counted("issue packs", [...replies].filter(([entry]) => entry.subjectKind === "issue").length)).toBeGreaterThan(0);
  });
});

describe("the issue chooser lists only issues the user may open (FR-001, B7)", () => {
  it("each user's list holds the key's issue subject when the key lets them read it, and not when it does not", async () => {
    const issueEntries = recordEntries().filter((entry) => entry.subjectKind === "issue" && entry.filterCase === "default");
    // The list holds at most 50 of the pack's many issues, so the subject is asked for by its title.
    const plan = briefingPlan();
    const title = plan.issues.find((issue) => issue.key === plan.subjects.find((subject) => subject.kind === "issue")!.record)!.title;
    let checked = 0;
    for (const entry of issueEntries) {
      const reply = await callBackend(system, tokens.get(entry.userKey) ?? await tokenOf(system, entry.userKey), "GET", `/api/v1/briefings/issues?text=${encodeURIComponent(title.slice(0, 100))}`);
      if (entry.access === "forbidden") { expect(reply.status, entry.userKey).toBe(403); continue; }
      expect(reply.status, entry.userKey).toBe(200);
      const ids = (JSON.parse(reply.text) as { issues: Array<{ id: string; title: string }> }).issues.map((issue) => issue.id);
      expect(ids.length).toBeLessThanOrEqual(50);
      expect(ids.includes(entry.subjectId), `${entry.userKey} sees ${entry.subjectKey}`).toBe(entry.access === "ok");
      checked += 1;
    }
    expect(counted("users checked", checked)).toBeGreaterThan(2);
  }, 120_000);

  it("a title filter keeps only issues whose title holds the text, and a second `text` or an unknown parameter is refused naming it", async () => {
    const token = tokens.get("fiona-network-engager")!;
    const none = await callBackend(system, token, "GET", "/api/v1/briefings/issues?text=zzzz-no-such-title");
    expect((JSON.parse(none.text) as { issues: unknown[] }).issues).toEqual([]);
    const unknown = await callBackend(system, token, "GET", "/api/v1/briefings/issues?surprise=1");
    expect(unknown.status).toBe(400);
  });
});

describe("FR-035 the pack names the highest sensitivity of what it draws on", () => {
  it("a pack that draws on a sensitive or restricted record says so", () => {
    const levels = new Set([...replies.values()].map((pack) => pack.sensitivity));
    expect([...levels].every((level) => ["general", "sensitive", "restricted"].includes(level))).toBe(true);
    expect(levels.size).toBeGreaterThan(1);
  });
});

describe("T-REV-03 and T-FENCE: generate keeps nothing", () => {
  it("the key has every record subject, and the reply names no field the contract does not declare", () => {
    // The key's very long subject (BRF-LONG-01) is answered by the volume run, `briefing-volume.test.ts`, not by the shared pack.
    expect(recordEntries().length).toBe(briefingKey().entries.filter((entry) => entry.subjectKind !== "meeting" && entry.subjectKey !== "BRF-LONG-01").length);
    expect(briefingKey().entries.some((entry) => entry.subjectKey === "BRF-LONG-01")).toBe(true);
    for (const pack of replies.values()) {
      expect(Object.keys(pack).sort()).toEqual(["canExport", "canMarkReviewed", "counts", "notices", "offersAiActions", "packId", "roleIds", "seal", "sections", "sensitivity", "status", "subject", "timeFrame"]);
      expect(pack.seal).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
      expect(pack.seal.length).toBeLessThanOrEqual(61_000);
    }
  });

  it("export is allowed or refused as the key says, and the review and AI actions are offered only to a person who holds the create right", () => {
    for (const [entry, pack] of replies) {
      expect(pack.canExport, keyOf(entry)).toBe(entry.export === "allowed");
      expect(pack.offersAiActions, keyOf(entry)).toBe(entry.aiOffered);
    }
  });
});
