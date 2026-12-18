// NotesPort 1.0.0: what the hub may ask the OneNote notes connector, CON-06 (FR-017, FR-020, FR-035, FR-036, FR-038;
// S/contracts/notes-workbooks-ports.md). Only hub types leave the port: no Graph name, id or shape comes out of it.
// The port only reads, and only notebooks the signed-in user owns. There is deliberately no create, change, move or
// delete operation (MS-33): a new capability is a new port version and a G3 change.
import type { ConnectorResult } from "../shared/result";
import type { RequestContext } from "../shared/request-context";
import type { ConnectorIdentity } from "../shared/types";

/**
 * Who is calling and with which token. The same shape as the other connectors' CallContext; it is declared again here
 * because one connector may not import another (`connectors-are-independent`).
 */
export interface CallContext {
  /** Must be `signed-in`; a service identity is refused before any request (FR-035). */
  identity: ConnectorIdentity;
  /** The signed-in user's own delegated token, 1 to 8,192 characters. Never logged or kept. */
  userToken: string;
  /** The request identifier, sent to Graph as `client-request-id`. */
  requestContext: RequestContext;
}

export interface Notebook {
  /** The stable reference of the notebook; opaque to the hub. */
  notebookRef: string;
  displayName: string;
  changedAt: string;
}

export interface Section {
  sectionRef: string;
  displayName: string;
}

/** A page as a listing shows it: no text. */
export interface PageSummary {
  /** The stable page reference; the same page always has the same one (FR-018). */
  pageRef: string;
  title: string;
  changedAt: string;
}

export interface PageListing {
  pages: PageSummary[];
  /** Give this back to `listPages` for the next part; absent on the last part. */
  nextCursor?: string;
}

/** A page with its text. The text is data: nothing in it is ever acted on (FR-025). */
export interface PageContent {
  pageRef: string;
  title: string;
  changedAt: string;
  /** Tags dropped, entities decoded, whitespace folded, at most 100,000 characters. */
  text: string;
  /** True when the page holds an image or an attached object that was not read. */
  hasImagesOrAttachments: boolean;
}

/** What `health()` reports: from a TLS connect only, never a notebook read. */
export interface HealthReport {
  state: "available" | "unavailable";
  breaker: "closed" | "open";
}

/** The operation names a caller may use, in the order of the port contract. Nothing creates, changes, moves or deletes. */
export const NOTES_PORT_CAPABILITIES = ["listOwnNotebooks", "listSections", "listPages", "readPage", "health", "capabilities"] as const;
export type NotesCapability = (typeof NOTES_PORT_CAPABILITIES)[number];

export interface NotesPort {
  /** The notebooks the caller owns. A notebook shared with the caller is not listed (A-04). */
  listOwnNotebooks(context: CallContext): Promise<ConnectorResult<Notebook[]>>;
  /** The sections of an owned notebook. A notebook not owned is `not_found`, the same as a missing one. */
  listSections(context: CallContext, notebookRef: string): Promise<ConnectorResult<Section[]>>;
  /** One part of a section's pages. A listing holding a page of a notebook not owned is `not_found` as a whole. */
  listPages(context: CallContext, sectionRef: string, cursor?: string): Promise<ConnectorResult<PageListing>>;
  /** One page with its text. A page not owned is `not_found` and its content is never requested. */
  readPage(context: CallContext, pageRef: string): Promise<ConnectorResult<PageContent>>;
  health(): Promise<HealthReport>;
  capabilities(): readonly NotesCapability[];
}
