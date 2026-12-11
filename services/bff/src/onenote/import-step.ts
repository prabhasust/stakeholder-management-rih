// One step of the OneNote import (F-033 FR-017, FR-018, FR-021; data-model §2). The user's own pages become capture items that
// hold the page reference, title and changed time only: no page text is stored (ADR-F033-05, FR-042). At most 20 pages are
// looked at in one step, and the step gives a cursor so the web app can call again with the same choice until there is none.
//
// For each page: already an item of this user (new, confirmed or dismissed) -> skipped; the page is read once to be sure it
// can be read -> if it cannot, it is reported and creates nothing; otherwise one item is made. A page that cannot be read does
// not stop the step. The reads are made as the user through the notes gateway, so a notebook or section the user does not own
// is not_found, the same as a missing one (FR-017).
import { randomUUID } from "node:crypto";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { captureAccessOf } from "../capture/capture-access";
import { withSourceLock } from "../capture/capture-locks";
import { asOneCaptureRead, withCaptureChangeRecorded } from "../capture/capture-logging";
import { ownItems } from "../capture/capture-records";
import type { RegisterReader } from "../register/register-reads";
import type { UserNotes } from "./notes-gateway";

/** The most pages one step looks at (the contract's `maxItems`). */
export const PAGES_PER_STEP = 20;
const OPERATION = "importOneNotePages";

export interface ImportChoice {
  notebooks: readonly string[];
  sections: readonly string[];
  /** Where the last step stopped: the section, the part of its page list, and the page within that part. */
  cursor?: ImportPosition;
}

export interface ImportPosition {
  section: number;
  listing: number;
  offset: number;
}

/** The contract's OneNoteImportResult. */
export interface ImportResult {
  created: number;
  skipped: Array<{ pageRef: string; reason: "already-imported" }>;
  notImported: Array<{ pageRef: string; reason: "bad_data" | "too_large" }>;
  next: string | null;
}

export type ImportOutcome =
  | { kind: "done"; result: ImportResult }
  /** A notebook or section is not the user's, or is missing: one answer for both. */
  | { kind: "not_found" }
  /** The notes service, the record store or the access log failed before this step did anything. */
  | { kind: "failed"; failure: ConnectorFailureResult };

export interface ImportContext {
  reader: RegisterReader;
  notes: UserNotes;
  securityEvents?: SecurityEventOutbox;
  now: Date;
}

/** The cursor as the web app holds it: three whole numbers. */
export const cursorText = (position: ImportPosition): string => `${position.section}.${position.listing}.${position.offset}`;

export function readCursor(text: string): ImportPosition | undefined {
  const match = /^(\d{1,5})\.(\d{1,9})\.(\d{1,5})$/.exec(text);
  return match ? { section: Number(match[1]), listing: Number(match[2]), offset: Number(match[3]) } : undefined;
}

type Sections = { refs: string[] } | { outcome: ImportOutcome };

/** The sections to read: those of each chosen notebook, then the chosen sections, each once. */
async function sectionsOf(notes: UserNotes, choice: ImportChoice): Promise<Sections> {
  const refs: string[] = [];
  for (const notebook of choice.notebooks) {
    const listed = await notes.listSections(notebook);
    if (listed.status === "failure") return { outcome: listed.error.category === "not_found" ? { kind: "not_found" } : { kind: "failed", failure: listed } };
    refs.push(...listed.value.map((section) => section.sectionRef));
  }
  refs.push(...choice.sections);
  return { refs: [...new Set(refs)] };
}

type PageResult =
  | { kind: "created" }
  | { kind: "skipped" }
  | { kind: "not_imported"; reason: "bad_data" | "too_large" }
  /** The step cannot go on: the notes service or the store is not answering. */
  | { kind: "stopped"; failure: ConnectorFailureResult };

/** One page, under the page's lock so two imports at once make one item. */
function importPage(context: ImportContext, page: { pageRef: string; title: string; changedAt: string }): Promise<PageResult> {
  const { reader, notes } = context;
  return withSourceLock(reader.request.caller.objectId, page.pageRef, async (): Promise<PageResult> => {
    const held = await asOneCaptureRead(reader, OPERATION, () => ownItems(reader.request, { where: { sourceReference: page.pageRef }, fields: ["sourceType"], pageSize: 5 }), (read) => read.status === "success");
    if (held.status === "failure") return { kind: "stopped", failure: held };
    if (held.value.records.some((item) => item.sourceType === "onenote-page")) return { kind: "skipped" };

    // The page is read once to know it can be read; its text is dropped here and kept nowhere.
    const read = await notes.readPage(page.pageRef);
    if (read.status === "failure") {
      const { category, ruleId } = read.error;
      if (category === "bad_data") return { kind: "not_imported", reason: ruleId === "too_large" ? "too_large" : "bad_data" };
      // A page that was listed and is gone now cannot be imported either; it does not stop the others.
      if (category === "not_found") return { kind: "not_imported", reason: "bad_data" };
      return { kind: "stopped", failure: read };
    }

    const user = await reader.user();
    const access = captureAccessOf(user);
    const itemId = randomUUID();
    const fields = {
      sourceType: "onenote-page", sourceReference: page.pageRef, sourceTitle: page.title.slice(0, 200), sourceChangedAt: new Date(page.changedAt).toISOString(),
      status: "new" as const, user: user.hubUserId, proposedMatches: "", proposedSummaryAndFields: "", ...access,
    };
    const created = await withCaptureChangeRecorded(context, {
      step: "created", action: "create", itemId, ...access,
      call: () => reader.request.store.createRecord("capture-item", fields, itemId),
    });
    return created.status === "failure" ? { kind: "stopped", failure: created } : { kind: "created" };
  });
}

/**
 * Runs one step. `not_found` when a chosen notebook or section is not the user's. A failure after some pages were done ends
 * the step there with a cursor, so the next call goes on; a failure before any page is the step's failure.
 */
export async function runImportStep(context: ImportContext, choice: ImportChoice): Promise<ImportOutcome> {
  const found = await sectionsOf(context.notes, choice);
  if ("outcome" in found) return found.outcome;
  const sections = found.refs;
  const result: ImportResult = { created: 0, skipped: [], notImported: [], next: null };
  let { section, listing, offset } = choice.cursor ?? { section: 0, listing: 0, offset: 0 };
  let looked = 0;

  const stoppedHere = (failure: ConnectorFailureResult): ImportOutcome =>
    looked === 0 ? { kind: "failed", failure } : { kind: "done", result: { ...result, next: cursorText({ section, listing, offset }) } };

  while (section < sections.length && looked < PAGES_PER_STEP) {
    const listed = await context.notes.listPages(sections[section], listing === 0 ? undefined : String(listing));
    if (listed.status === "failure") return listed.error.category === "not_found" ? { kind: "not_found" } : stoppedHere(listed);
    const { pages, nextCursor } = listed.value;
    for (; offset < pages.length && looked < PAGES_PER_STEP; offset += 1) {
      const page = pages[offset];
      const done = await importPage(context, page);
      if (done.kind === "stopped") return stoppedHere(done.failure);
      looked += 1;
      if (done.kind === "created") result.created += 1;
      else if (done.kind === "skipped") result.skipped.push({ pageRef: page.pageRef, reason: "already-imported" });
      else result.notImported.push({ pageRef: page.pageRef, reason: done.reason });
    }
    if (offset >= pages.length) {
      // This part of the section is finished: on to its next part, or the next section.
      [section, listing, offset] = nextCursor === undefined ? [section + 1, 0, 0] : [section, Number(nextCursor), 0];
    }
  }
  return { kind: "done", result: { ...result, next: section < sections.length ? cursorText({ section, listing, offset }) : null } };
}
