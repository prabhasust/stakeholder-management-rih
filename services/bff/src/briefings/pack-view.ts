// F-030 (data-model sections 2, 3, 6 and 9; FR-005, FR-009, FR-035, FR-036): turns the lines the builders made into the pack the
// caller receives. It cuts each section at its cap (and the pack at 350 records), numbers the citations, finds the highest
// sensitivity, and signs the seal. The pack exists only in this reply: nothing is stored (FR-019).
import { createHash, randomUUID } from "node:crypto";
import { linkOf } from "../assistant/answer-view";
import { CAPS, SECTION_IDS, type SectionId } from "./caps";
import type { PackNotice } from "./briefing-messages";
import { SOURCE_TABLES, type BuiltLine, type SectionLines, type Source, type SourceTable } from "./pack-types";
import { digestOf, expiryOf, sealPack, type PackSection, type Sealer, type SealLine, type SealPayload } from "./seal";

/** The kinds whose record page exists now (data-model section 9). Every other kind says "No page yet" (FR-036). */
const KINDS_WITH_A_PAGE: readonly SourceTable[] = ["person", "organisation", "interaction", "commitment", "risk"];
const LEVELS = ["general", "sensitive", "restricted"] as const;

export interface ViewCitation { number: number; table: string; recordId: string; title: string; link?: string; noPageYet: boolean }
export interface ViewLine {
  lineId: string; kind: "from-records" | "ai"; state?: "ai-draft" | "ai-edited" | "ai-confirmed"; aiType?: "relationship-summary" | "insight";
  text: string; pointKind?: string; marker?: "unverified";
  table?: { title: string; owner: string; dueDate: string; overdue: boolean }; citations: ViewCitation[];
}
export interface ViewSection { id: SectionId; lines: ViewLine[]; noneRecorded: boolean; notShown: number }
export interface BriefingPackView {
  packId: string; subject: { kind: string; id: string; title: string }; timeFrame: string; roleIds: string[]; status: "ai-draft" | "reviewed";
  reviewedBy?: string; reviewedOn?: string;
  sensitivity: string; sections: ViewSection[]; notices: PackNotice[]; counts: { fromRecords: number; aiToConfirm: number };
  canMarkReviewed: boolean; canExport: boolean; offersAiActions: boolean; seal: string;
}

/** The first 16 hex characters of SHA-256 over `section | template | sorted source ids` (data-model section 4). */
export function lineIdOf(sectionId: SectionId, line: BuiltLine): string {
  // An AI line keeps the id it was made with, so editing its words never changes which line it is.
  if (line.lineId !== undefined) return line.lineId;
  const ids = line.sources.map((source) => source.id).sort().join(",");
  return createHash("sha256").update(`${sectionId}|${line.templateId}|${ids}`).digest("hex").slice(0, 16);
}

/** The highest level of the sources; a level the code does not know is read as restricted (fail closed, P7). */
export function highestSensitivity(sources: readonly Source[]): "general" | "sensitive" | "restricted" {
  let highest = 0;
  for (const source of sources) {
    const level = LEVELS.indexOf(source.sensitivity as (typeof LEVELS)[number]);
    highest = Math.max(highest, level < 0 ? LEVELS.length - 1 : level);
  }
  return LEVELS[highest];
}

export interface Cut {
  sections: Array<{ id: SectionId; lines: BuiltLine[]; notShown: number }>;
  /** Every record the kept lines cite, and the subject, each once. */
  drawnOn: Source[];
}

/** Keeps each section's first lines up to its cap, and stops adding records once 350 are drawn on; says how many were left out. */
export function cutToCaps(lines: SectionLines, subject: Source): Cut {
  const drawn = new Map<string, Source>([[subject.id, subject]]);
  const sections = SECTION_IDS.map((id) => {
    const kept: BuiltLine[] = [];
    let notShown = 0;
    for (const line of lines[id]) {
      const added = line.sources.filter((source) => !drawn.has(source.id));
      const fits = kept.length < CAPS.sectionLines[id] && drawn.size + new Set(added.map((source) => source.id)).size <= CAPS.drawnOn;
      if (!fits) { notShown += 1; continue; }
      kept.push(line);
      for (const source of line.sources) drawn.set(source.id, source);
    }
    return { id, lines: kept, notShown };
  });
  return { sections, drawnOn: [...drawn.values()] };
}

/** What a review or an export is given about the pack the person saw: the seal that was opened and, for a review, who reviews and when. */
export interface ReviewFacts { sealed: SealPayload; reviewedBy?: string; reviewedOn?: string }

/**
 * Keeps only the lines the person saw, as they were (R-08). A line the seal holds that is no longer built (its source now fails the
 * user's access, or is gone) is dropped with `lines-dropped-access`; one whose wording no longer matches the seal's digest is dropped
 * with `lines-changed`, or `position-changed` in the positions section. A line the seal does not hold was never shown, so it is left out.
 * The records the kept lines cite are the pack's `drawnOn` again.
 */
export function keepSealedLines(cut: Cut, sealed: SealPayload, subject: Source): { cut: Cut; notices: PackNotice[] } {
  const sealedDigests = new Map(sealed.lines.filter((line) => line.kind === "from-records").map((line) => [line.lineId, line.digest]));
  const found = new Set<string>();
  const notices = new Set<PackNotice>();
  const drawn = new Map<string, Source>([[subject.id, subject]]);
  const sections = cut.sections.map((section) => {
    const kept: BuiltLine[] = [];
    // A line the person never saw is counted as not shown, so a section that was cut still says so.
    let notShown = section.notShown;
    for (const line of section.lines) {
      const lineId = lineIdOf(section.id, line);
      // An AI line was checked against the seal when it was rebuilt (ai-line-rebuild.ts), so it passes through.
      if (line.ai !== undefined) { kept.push(line); for (const source of line.sources) drawn.set(source.id, source); continue; }
      const digest = sealedDigests.get(lineId);
      if (digest === undefined) { notShown += 1; continue; }
      found.add(lineId);
      if (digest !== digestOf(line.text)) { notices.add(section.id === "approved-positions" ? "position-changed" : "lines-changed"); continue; }
      kept.push(line);
      for (const source of line.sources) drawn.set(source.id, source);
    }
    return { ...section, lines: kept, notShown };
  });
  // A sealed line that is no longer built is a source the user can no longer open, or a position that is no longer current: the
  // quoted version or its review point is gone because the position has a new version or none (FR-006). The seal's sources tell which.
  const tablesBySourceIndex = SOURCE_TABLES.flatMap((table) => (sealed.drawnOn[table] ?? []).map(() => table));
  for (const line of sealed.lines.filter((held) => held.kind === "from-records" && !found.has(held.lineId))) {
    const aboutPosition = line.sources.some((index) => tablesBySourceIndex[index] === "position" || tablesBySourceIndex[index] === "position-version");
    notices.add(aboutPosition ? "position-changed" : "lines-dropped-access");
  }
  return { cut: { sections, drawnOn: [...drawn.values()] }, notices: [...notices] };
}

/** `drawnOn` of the seal, grouped by kind in the fixed order of section 9, and the index of every record in that order. */
export function drawnOnIndex(drawnOn: readonly Source[]): { groups: Record<string, string[]>; indexOf: Map<string, number> } {
  const groups: Record<string, string[]> = {};
  const indexOf = new Map<string, number>();
  let next = 0;
  for (const table of SOURCE_TABLES) {
    const ids = drawnOn.filter((source) => source.table === table).map((source) => source.id);
    if (ids.length === 0) continue;
    groups[table] = ids;
    for (const id of ids) indexOf.set(id, next++);
  }
  return { groups, indexOf };
}

function citationsOf(line: BuiltLine, numbers: Map<string, number>): ViewCitation[] {
  const unique = [...new Map(line.sources.map((source) => [source.id, source])).values()];
  return unique.map((source) => {
    if (!numbers.has(source.id)) numbers.set(source.id, numbers.size + 1);
    const hasPage = KINDS_WITH_A_PAGE.includes(source.table);
    return {
      number: numbers.get(source.id)!, table: source.table, recordId: source.id, title: source.title,
      ...(hasPage ? { link: linkOf({ kind: "record", table: source.table, recordId: source.id }) } : {}), noPageYet: !hasPage,
    };
  });
}

export interface PackFacts {
  subject: { kind: "person" | "organisation" | "issue" | "meeting"; id: string; title: string; source: Source };
  timeFrame: string;
  roleIds: string[];
  callerOid: string;
  now: Date;
  /** Whether the user's role holds a create grant, and the export right over every record drawn on (FR-033). */
  mayCreate: boolean;
  mayExportEverything: (drawnOn: readonly Source[]) => boolean;
  /** The notices known before the cut: the AI reason and, for a meeting, the invitees left out. */
  notices: PackNotice[];
  aiAvailable: boolean;
  readCapReached: boolean;
  /** The pack's id when it is made at generate, so the AI Suggestion log rows can name it before the reply exists. */
  packId?: string;
  /** A meeting's matched invitees (at most 50); sealed so a review can rebuild the pack. */
  inviteeIds?: string[];
  /** Set for a review or an export: the pack is rebuilt to what the sealed pack held, and kept as it was made (same id, same expiry). */
  review?: ReviewFacts;
}

/** Builds the reply and its seal. The seal is the only copy of the pack's structure; the lines' wording is in the reply alone. */
export function packViewOf(sealer: Sealer, lines: SectionLines, facts: PackFacts): BriefingPackView | undefined {
  const fullCut = cutToCaps(lines, facts.subject.source);
  const kept = facts.review === undefined ? undefined : keepSealedLines(fullCut, facts.review.sealed, facts.subject.source);
  const cut = kept?.cut ?? fullCut;
  const reviewedBy = facts.review?.sealed.status === "reviewed" ? facts.review.sealed.reviewedBy : facts.review?.reviewedBy;
  const reviewedOn = facts.review?.sealed.status === "reviewed" ? facts.review.sealed.reviewedOn : facts.review?.reviewedOn;
  // A pack is reviewed when its seal says so or when this request marks it; an action on an AI line leaves the status as the seal has it.
  const isReviewed = facts.review !== undefined && (facts.review.sealed.status === "reviewed" || facts.review.reviewedBy !== undefined);
  const { groups, indexOf } = drawnOnIndex(cut.drawnOn);
  const packId = facts.review?.sealed.packId ?? facts.packId ?? randomUUID();
  const numbers = new Map<string, number>();

  const viewSections: ViewSection[] = [];
  const sealSections: PackSection[] = [];
  for (const section of cut.sections) {
    const viewLines: ViewLine[] = [];
    const sealLines: SealLine[] = [];
    for (const line of section.lines) {
      const lineId = lineIdOf(section.id, line);
      const kind = line.ai === undefined ? "from-records" : "ai";
      viewLines.push({
        lineId, kind, ...(line.ai ? { state: line.ai.state, aiType: line.ai.type } : {}), text: line.text,
        ...(line.pointKind ? { pointKind: line.pointKind } : line.ai?.type === "insight" ? { pointKind: "ai-insight" } : {}), ...(line.marker ? { marker: line.marker } : {}),
        ...(line.table ? { table: line.table } : {}), citations: citationsOf(line, numbers),
      });
      // An AI line's digest is of the words as produced, edited or confirmed; the seal never holds the words themselves.
      sealLines.push({
        lineId, kind, ...(line.ai ? { state: line.ai.state, aiType: line.ai.type } : {}), digest: line.ai?.digest ?? digestOf(line.text),
        sources: [...new Set(line.sources.map((source) => indexOf.get(source.id)!))],
      });
    }
    viewSections.push({ id: section.id, lines: viewLines, noneRecorded: viewLines.length === 0 && section.notShown === 0, notShown: section.notShown });
    sealSections.push({ id: section.id, lines: sealLines, notShown: section.notShown });
  }

  const payload: Omit<SealPayload, "lines"> = {
    v: 1, packId, oid: facts.callerOid, subject: { kind: facts.subject.kind, id: facts.subject.id }, timeFrame: facts.timeFrame, roleIds: facts.roleIds,
    issuedAt: facts.review?.sealed.issuedAt ?? facts.now.toISOString(), expiresAt: facts.review?.sealed.expiresAt ?? expiryOf(facts.now),
    status: isReviewed ? "reviewed" : "ai-draft", ...(isReviewed ? { reviewedBy, reviewedOn } : {}),
    aiAvailable: facts.aiAvailable, drawnOn: groups,
  };
  // A meeting's seal names the matched invitees, so a review and an export rebuild the same pack without asking the calendar who was invited.
  const inviteeIds = facts.inviteeIds ?? facts.review?.sealed.subject.inviteeIds;
  if (inviteeIds !== undefined) payload.subject = { ...payload.subject, inviteeIds };
  const sealed = sealPack(sealer, { payload, sections: sealSections });
  if (sealed.kind === "unavailable") return undefined;

  // The seal may have cut more lines from the end of a section to fit its limit; the reply drops the same lines and counts them.
  const finalSections = viewSections.map((section) => {
    const notShown = sealed.notShown[section.id];
    const lines = section.lines.slice(0, section.lines.length - (notShown - section.notShown));
    return { ...section, lines, notShown, noneRecorded: lines.length === 0 && notShown === 0 };
  });
  const cutAnyLine = finalSections.some((section) => section.notShown > 0);
  const lineCount = finalSections.reduce((total, section) => total + section.lines.length, 0);
  const allLines = finalSections.flatMap((section) => section.lines);
  const aiLineCount = allLines.filter((line) => line.kind === "ai").length;
  const aiToConfirm = allLines.filter((line) => line.kind === "ai" && line.state !== "ai-confirmed").length;
  const notices = [...facts.notices, ...(kept?.notices ?? []), ...(cutAnyLine || facts.readCapReached ? (["pack-shortened"] as const) : [])];
  const sources = cut.drawnOn;
  // Always asked, so a caller that wants the records the pack draws on (an export) is given them.
  const everythingExportable = facts.mayExportEverything(sources);
  return {
    packId, subject: { kind: facts.subject.kind, id: facts.subject.id, title: facts.subject.title }, timeFrame: facts.timeFrame, roleIds: facts.roleIds,
    status: isReviewed ? "reviewed" : "ai-draft", ...(isReviewed ? { reviewedBy, reviewedOn } : {}),
    sensitivity: highestSensitivity(sources), sections: finalSections, notices: [...new Set(notices)],
    // `fromRecords` counts every line that holds a source, as before; `aiToConfirm` counts the AI lines a person has not confirmed yet.
    counts: { fromRecords: lineCount - aiLineCount, aiToConfirm },
    // The service decides, not the page: a pack with an AI line still to confirm cannot be marked reviewed (FR-011, FR-018).
    canMarkReviewed: facts.mayCreate && lineCount > 0 && aiToConfirm === 0, canExport: facts.mayCreate && lineCount > 0 && everythingExportable,
    offersAiActions: facts.mayCreate, seal: sealed.seal,
  };
}
