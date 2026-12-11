// The one mapping between Graph OneNote names and hub names, CON-06 (FR-017, FR-020, FR-035; port contract).
// Every function builds a new hub value from the fields the table below lists, so any other Graph field is dropped here
// and no Graph data type leaves the connector (CF-03). This file also holds the page text extraction.
//
//   Graph                                   hub
//   notebook `id`                           Notebook.notebookRef
//   notebook `displayName`                  Notebook.displayName
//   notebook `lastModifiedDateTime`         Notebook.changedAt
//   notebook `userRole`                     never leaves (only decides whether the notebook is listed)
//   section `id`, `displayName`             Section.sectionRef, Section.displayName
//   page `id`                               PageSummary.pageRef / PageContent.pageRef
//   page `title`                            PageSummary.title / PageContent.title
//   page `lastModifiedDateTime`             PageSummary.changedAt / PageContent.changedAt
//   page `parentNotebook.userRole`          never leaves (decides `not_found`)
//   page content (HTML)                     PageContent.text and PageContent.hasImagesOrAttachments
import type { Notebook, PageContent, PageSummary, Section } from "./port";

export interface GraphNotebook { id: string; displayName: string; userRole: string; lastModifiedDateTime: string }
export interface GraphSection { id: string; displayName: string }
export interface GraphPage { id: string; title: string; lastModifiedDateTime: string; parentNotebook: { id: string; userRole: string } }

/** The most text kept from one page (FR-020). */
export const MAX_PAGE_TEXT_CHARACTERS = 100_000;

/** Only a notebook the caller owns is offered or read (A-04). */
export const isOwned = (userRole: string): boolean => userRole === "Owner";

export const toNotebook = (notebook: GraphNotebook): Notebook => ({
  notebookRef: notebook.id, displayName: notebook.displayName, changedAt: notebook.lastModifiedDateTime,
});

export const toSection = (section: GraphSection): Section => ({ sectionRef: section.id, displayName: section.displayName });

export const toPageSummary = (page: GraphPage): PageSummary => ({ pageRef: page.id, title: page.title, changedAt: page.lastModifiedDateTime });

const NAMED_ENTITIES: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Decodes the named entities above and numeric ones (`&#38;`, `&#x26;`); an unknown entity is left as written. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z]{2,8});/g, (whole, name: string) => {
    if (name.startsWith("#")) {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED_ENTITIES[name] ?? whole;
  });
}

/**
 * A page that is not a whole HTML body cannot be read (`bad_data`): it needs one body element and every `<` must close.
 * This is a plain check, not a full HTML parser, because the text is only ever read, never rendered.
 */
export function parsesAsHtml(html: string): boolean {
  if (!/<body[\s>]/i.test(html) || !/<\/body\s*>/i.test(html)) return false;
  return !/<[^>]*$/.test(html);
}

/** The page text: scripts and styles removed, tags dropped, entities decoded, whitespace folded, at most 100,000 characters. */
export function extractPageText(html: string): string {
  const body = /<body[^>]*>([\s\S]*?)<\/body\s*>/i.exec(html)?.[1] ?? "";
  const withoutCode = body.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
  // Block ends become a space so two paragraphs never run together into one word.
  const withoutTags = withoutCode.replace(/<[^>]*>/g, " ");
  return decodeEntities(withoutTags).replace(/\s+/g, " ").trim().slice(0, MAX_PAGE_TEXT_CHARACTERS);
}

/** An image or an attached object is on the page (not read; FR-020). */
export const hasImagesOrAttachments = (html: string): boolean => /<(img|object)[\s/>]/i.test(html);

export function toPageContent(page: GraphPage, html: string): PageContent {
  return {
    pageRef: page.id, title: page.title, changedAt: page.lastModifiedDateTime,
    text: extractPageText(html), hasImagesOrAttachments: hasImagesOrAttachments(html),
  };
}
