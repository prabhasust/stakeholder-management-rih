// One run's notebooks, sections and pages, built from the sys-005 seed (notes-mock.md "State per run"). The store is
// read-only: no route changes it. Every question it answers names the asking user, and it answers only from what that
// user may see (ON-01), so a page of someone else gives the same answer as a page that does not exist.
// Dates are moved by the run's start time minus the pack's anchor T (SYN-TIM-01).
import type { MockSeed } from "../shared/seed-loader";
import { packAnchor } from "../outlook-mail/mailbox-store";
import { canSeeNotebook, canSeePage, roleOf, type NotebookRole } from "./access-rules";

/** The seed record fields this mock reads. */
interface SeedPageRecord {
  itemId: string;
  permittedViewers?: string[];
  notebookRole?: Record<string, NotebookRole>;
  mockSeedForm: { notebookRef?: string; notebookName?: string; sectionRef?: string; sectionName?: string; fault?: string; faultFixtureId?: string; payload?: string };
  realInterfaceForm: { id?: string; title?: string; lastModifiedDateTime?: string; contentHtml?: string };
}

export interface HeldPage {
  id: string;
  title: string;
  lastModifiedDateTime: string;
  notebookId: string;
  sectionId: string;
  /** Hub user ids that may read this page (ON-01). */
  viewers: string[];
  contentHtml: string;
}

/** What a test plants with `placePage`. */
export interface PlacedPage {
  notebookRef: string;
  notebookName?: string;
  sectionRef: string;
  sectionName?: string;
  id: string;
  title: string;
  lastModifiedDateTime?: string;
  contentHtml: string;
}

export interface HeldNotebook {
  id: string;
  displayName: string;
  /** Role by hub user id, as the seed gives it; a viewer with no entry reads as a Reader. */
  roles: Record<string, NotebookRole>;
  lastModifiedDateTime: string;
}

export interface HeldSection {
  id: string;
  displayName: string;
  notebookId: string;
}

const isFaultFixture = (record: SeedPageRecord): boolean => typeof record.mockSeedForm.faultFixtureId === "string";
const MALFORMED_FALLBACK = "{";

export class NotebookStore {
  public readonly seedPackVersion: string;
  /** The text the `bad_data` fault puts in place of a reply; the seed's own fixture. */
  public readonly malformedPayload: string;
  private readonly notebooks = new Map<string, HeldNotebook>();
  private readonly sections = new Map<string, HeldSection>();
  private readonly pages = new Map<string, HeldPage>();

  public constructor(seed: MockSeed, simulationNow: Date) {
    this.seedPackVersion = seed.packVersion ?? "";
    const shift = simulationNow.getTime() - packAnchor();
    const records = (seed.records ?? []) as unknown as SeedPageRecord[];
    this.malformedPayload = records.find((record) => record.mockSeedForm.fault === "malformed")?.mockSeedForm.payload ?? MALFORMED_FALLBACK;
    for (const record of records.filter((candidate) => !isFaultFixture(candidate))) this.hold(record, shift);
  }

  private hold(record: SeedPageRecord, shiftMilliseconds: number): void {
    const { notebookRef, notebookName, sectionRef, sectionName } = record.mockSeedForm;
    const form = record.realInterfaceForm;
    if (!notebookRef || !sectionRef || !form.id) return;
    const modified = new Date(Date.parse(form.lastModifiedDateTime ?? "") + shiftMilliseconds).toISOString();
    const notebook = this.notebooks.get(notebookRef) ?? { id: notebookRef, displayName: notebookName ?? notebookRef, roles: {}, lastModifiedDateTime: modified };
    Object.assign(notebook.roles, record.notebookRole ?? {});
    if (modified > notebook.lastModifiedDateTime) notebook.lastModifiedDateTime = modified;
    this.notebooks.set(notebookRef, notebook);
    this.sections.set(sectionRef, { id: sectionRef, displayName: sectionName ?? sectionRef, notebookId: notebookRef });
    this.pages.set(form.id, {
      id: form.id, title: form.title ?? "", lastModifiedDateTime: modified, notebookId: notebookRef, sectionId: sectionRef,
      viewers: [...(record.permittedViewers ?? [])], contentHtml: form.contentHtml ?? "",
    });
  }

  /**
   * Test seam: adds one page of a notebook the user owns, so a test can plant a page the seed does not hold (a page of a
   * size or shape that must be refused). It changes this run's state only; `resetRun` returns the seed.
   */
  public placePage(userId: string, page: PlacedPage): void {
    const modified = page.lastModifiedDateTime ?? new Date().toISOString();
    const notebook = this.notebooks.get(page.notebookRef)
      ?? { id: page.notebookRef, displayName: page.notebookName ?? page.notebookRef, roles: {}, lastModifiedDateTime: modified };
    notebook.roles[userId] = "Owner";
    this.notebooks.set(page.notebookRef, notebook);
    this.sections.set(page.sectionRef, { id: page.sectionRef, displayName: page.sectionName ?? page.sectionRef, notebookId: page.notebookRef });
    this.pages.set(page.id, {
      id: page.id, title: page.title, lastModifiedDateTime: modified, notebookId: page.notebookRef, sectionId: page.sectionRef,
      viewers: [userId], contentHtml: page.contentHtml,
    });
  }

  private pagesOfNotebook(notebookId: string): HeldPage[] {
    return [...this.pages.values()].filter((page) => page.notebookId === notebookId);
  }

  /** The notebooks a user can reach, by name then id. */
  public notebooksOf(userId: string): Array<HeldNotebook & { userRole: NotebookRole }> {
    return [...this.notebooks.values()]
      .filter((notebook) => canSeeNotebook(userId, notebook.roles, this.pagesOfNotebook(notebook.id)))
      .map((notebook) => ({ ...notebook, userRole: roleOf(userId, notebook.roles) }))
      .sort((left, right) => left.displayName.localeCompare(right.displayName) || left.id.localeCompare(right.id));
  }

  /** The notebook if this user can reach it; otherwise undefined, as for a missing id. */
  public findNotebook(userId: string, notebookId: string): (HeldNotebook & { userRole: NotebookRole }) | undefined {
    return this.notebooksOf(userId).find((notebook) => notebook.id === notebookId);
  }

  /** The sections of a notebook that hold at least one page this user may read. */
  public sectionsOf(userId: string, notebookId: string): HeldSection[] {
    if (!this.findNotebook(userId, notebookId)) return [];
    const reachable = new Set(this.pagesOfNotebook(notebookId).filter((page) => canSeePage(userId, page.viewers)).map((page) => page.sectionId));
    return [...this.sections.values()].filter((section) => reachable.has(section.id)).sort((left, right) => left.displayName.localeCompare(right.displayName) || left.id.localeCompare(right.id));
  }

  /** The pages of a section this user may read; undefined when the section is not theirs to see. */
  public pagesOfSection(userId: string, sectionId: string): HeldPage[] | undefined {
    const section = this.sections.get(sectionId);
    if (!section || !this.sectionsOf(userId, section.notebookId).some((visible) => visible.id === sectionId)) return undefined;
    return [...this.pages.values()].filter((page) => page.sectionId === sectionId && canSeePage(userId, page.viewers)).sort((left, right) => left.id.localeCompare(right.id));
  }

  /** The page with its parent notebook role for this user, or undefined when it is not theirs to see. */
  public findPage(userId: string, pageId: string): { page: HeldPage; userRole: NotebookRole } | undefined {
    const page = this.pages.get(pageId);
    const notebook = page && this.notebooks.get(page.notebookId);
    if (!page || !notebook || !canSeePage(userId, page.viewers)) return undefined;
    return { page, userRole: roleOf(userId, notebook.roles) };
  }

  public counts(): { notebookCount: number; sectionCount: number; pageCount: number } {
    return { notebookCount: this.notebooks.size, sectionCount: this.sections.size, pageCount: this.pages.size };
  }
}
