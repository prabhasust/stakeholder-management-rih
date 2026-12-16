// F-030 (data-model sections 2 to 4): the plain shapes the section builders share. A builder gives back lines made of text and
// the records they draw on; `pack-view.ts` turns them into the reply. Nothing here reads a record or knows about HTTP.
import type { SectionId } from "./caps";

/** The kinds of record a line may draw on, in the fixed order of data-model section 9. A record's index in the seal follows it. */
export const SOURCE_TABLES = [
  "person", "organisation", "interaction", "commitment", "risk", "issue", "position", "position-version", "assessment", "relationship-assignment", "link",
] as const;
export type SourceTable = (typeof SOURCE_TABLES)[number];

/** One record a line draws on. `title` is what the citation shows; `sensitivity` feeds the pack's highest level (FR-035). */
export interface Source {
  table: SourceTable;
  id: string;
  title: string;
  sensitivity: string | undefined;
  /** The record's scope, so the export right can be asked of the access model (FR-033). */
  scope: string | undefined;
}

export type PointKind = "overdue-commitment" | "relationship-status" | "position-review-due";

export interface CommitmentTableRow { title: string; owner: string; dueDate: string; overdue: boolean }

/** A "From records" line before it is sealed. `templateId` is the template of data-model section 4. */
export interface BuiltLine {
  templateId: string;
  text: string;
  sources: Source[];
  pointKind?: PointKind;
  table?: CommitmentTableRow;
  marker?: "unverified";
}

export type SectionLines = Record<SectionId, BuiltLine[]>;
