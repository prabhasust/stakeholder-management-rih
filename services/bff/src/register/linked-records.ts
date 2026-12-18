// F-014 (FR-003, FR-004, A-06, DEC-F014-07, NFR-001): the linked lists and "last contact" of a person or organisation
// page, worked out only from rows the user may open. The caller reads the rows as the user (F-006); this module only
// counts and sorts them, so it never sees a row the user may not see.
// - Last contact: the latest link date over the person's links to confirmed interactions. A link on a draft interaction,
//   or on an interaction the user may not open, is not contact.
// - Linked lists: the commitments, issues, risks and documents a link points at, each with its stored status or its
//   document type and date. No "open" filter is applied (Q2).
// - Roll-up: an organisation page covers at most 300 people (3 pages of 100), the first 300 by record id.

/** A link as the register reads it: who, to what, in which role and on which date. */
export interface LinkRow {
  id: string;
  person: string;
  artefact: string;
  role: string | null;
  linkDate: string | null;
}

/** An interaction as the register reads it: only whether it is confirmed matters here. */
export interface InteractionRow {
  id: string;
  status: string | null;
}

/** A commitment, issue, risk or document the user may open, as read from its table. */
export interface ArtefactRow {
  id: string;
  title: string | null;
  status?: string | null;
  documentType?: string | null;
  documentDate?: string | null;
  /** An issue's type and state of play (F-022 CR-F022-05); null when F-006 masks the field. */
  issueType?: string | null;
  stateOfPlay?: string | null;
  /** A document's drive and item (F-024 CR-F024-06): the address of its page. */
  driveId?: string | null;
  driveItemId?: string | null;
  /** The date the list sorts and shows: a due date, a document date, or the record's change date. */
  date: string | null;
}

export type LinkedTable = "commitment" | "issue" | "risk" | "document";

/** One linked record as a page shows it (contract LinkedRecord). */
export interface LinkedRecord {
  id: string;
  table: LinkedTable;
  title: string | null;
  status?: string | null;
  documentType?: string | null;
  documentDate?: string | null;
  issueType?: string | null;
  stateOfPlay?: string | null;
  driveId?: string | null;
  driveItemId?: string | null;
  date: string | null;
}

export interface LinkedLists {
  commitments: LinkedRecord[];
  issues: LinkedRecord[];
  risks: LinkedRecord[];
  documents: LinkedRecord[];
  more?: boolean;
}

/** The artefacts read for a page, by table: only rows the user may open. */
export interface ArtefactRows {
  commitments: readonly ArtefactRow[];
  issues: readonly ArtefactRow[];
  risks: readonly ArtefactRow[];
  documents: readonly ArtefactRow[];
}

/** At most 3 pages of 100 people on an organisation page (NFR-001 store-call budget). */
export const ROLL_UP_PEOPLE_LIMIT = 300;
/** At most 100 records in each linked list (contract LinkedLists maxItems). */
export const LINKED_LIST_LIMIT = 100;

const CONFIRMED = "confirmed";

/** The links that count as contact: on an interaction the user may open that is confirmed. */
export function contactLinksOf(links: readonly LinkRow[], interactions: readonly InteractionRow[]): LinkRow[] {
  const confirmed = new Set(interactions.filter((interaction) => interaction.status === CONFIRMED).map((interaction) => interaction.id));
  return links.filter((link) => confirmed.has(link.artefact));
}

/** The latest date of contact, or null when there is none. Dates are ISO text, so the latest sorts last. */
export function lastContactOf(links: readonly LinkRow[], interactions: readonly InteractionRow[]): string | null {
  const dates = contactLinksOf(links, interactions).map((link) => link.linkDate).filter((date): date is string => date !== null);
  return dates.sort().at(-1) ?? null;
}

/** A record is kept for a list only when this says so; used by the role lens, before the list is cut at 100 (F-015 I-LENS-3). */
export type KeepRecord = (artefactId: string) => boolean;

function linkedOf(table: LinkedTable, rows: readonly ArtefactRow[], linked: ReadonlySet<string>, keep: KeepRecord): LinkedRecord[] {
  return rows.filter((row) => linked.has(row.id) && keep(row.id))
    // Latest first; a record with no date after the dated ones; the id keeps the order stable.
    .sort((first, second) => (second.date ?? "").localeCompare(first.date ?? "") || first.id.localeCompare(second.id))
    .map((row) => ({
      id: row.id, table, title: row.title, date: row.date,
      ...(table === "document"
        ? { documentType: row.documentType ?? null, documentDate: row.documentDate ?? null, driveId: row.driveId ?? null, driveItemId: row.driveItemId ?? null }
        : table === "issue"
          ? { status: row.status ?? null, issueType: row.issueType ?? null, stateOfPlay: row.stateOfPlay ?? null }
          : { status: row.status ?? null }),
    }));
}

/**
 * The records the links point at, list by list, each at most 100 long; `more` when a list was cut. With `keep`, a record it
 * refuses is left out first, so the cut and `more` count only the records kept (the role lens, F-015 FR-004).
 */
export function linkedListsOf(links: readonly LinkRow[], artefacts: ArtefactRows, keep: KeepRecord = () => true): LinkedLists {
  const linked = new Set(links.map((link) => link.artefact));
  const full = {
    commitments: linkedOf("commitment", artefacts.commitments, linked, keep),
    issues: linkedOf("issue", artefacts.issues, linked, keep),
    risks: linkedOf("risk", artefacts.risks, linked, keep),
    documents: linkedOf("document", artefacts.documents, linked, keep),
  };
  const more = Object.values(full).some((list) => list.length > LINKED_LIST_LIMIT);
  return {
    commitments: full.commitments.slice(0, LINKED_LIST_LIMIT),
    issues: full.issues.slice(0, LINKED_LIST_LIMIT),
    risks: full.risks.slice(0, LINKED_LIST_LIMIT),
    documents: full.documents.slice(0, LINKED_LIST_LIMIT),
    ...(more ? { more } : {}),
  };
}

/** The people an organisation page covers: the first 300 by record id, and whether that was all of them. */
export function rollUpPeople(ids: readonly string[]): { ids: string[]; complete: boolean } {
  const sorted = [...new Set(ids)].sort();
  return { ids: sorted.slice(0, ROLL_UP_PEOPLE_LIMIT), complete: sorted.length <= ROLL_UP_PEOPLE_LIMIT };
}
