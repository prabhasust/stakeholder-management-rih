// F-033 T085 (FR-024, FR-026; data-model §3.2; contracts/migration-bff.openapi.yaml SessionProposal): the proposals of a session, as
// plain steps the doors use. What the source gave is turned into the rows to write, a proposed person already in the hub is linked
// (FS-REG-02: the same full name, one match over the records the reader may open), and a row is turned into the view the reader is
// shown, with an opinion value kept back from a reader who may not see that field (FS-ACC-05, NFR-PRV-04).
import { randomUUID } from "node:crypto";
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { RegisterReader } from "../register/register-reads";
import { normalised } from "../register/duplicates";
import type { ProposedItem, ProposedValues } from "./proposal-source";

export const PROPOSAL_FIELDS = [
  "knowledgeSession", "proposalKind", "proposedValues", "sourcePassage", "linkTo", "status", "decidedBy", "decidedAt", "createdRecord", "scope", "sensitivity",
];

/** The table keeps up to 8,000 characters of values and 1,000 of passage; a proposal that does not fit is not written, never cut. */
const MOST_VALUES_CHARACTERS = 8_000;
const MOST_PASSAGE = 1_000;
const MOST_PROPERTIES = 40;
/**
 * ASSUMPTION: the store takes 60 writes in one change set, and the session's own change is one of them, so a request writes at
 * most 59 proposals (the contract allows 200). The change set is all or nothing, so a request never leaves half its proposals.
 */
export const MOST_PROPOSALS_PER_REQUEST = 59;

/** The interaction fields that hold an opinion (F-006's column-secured ones): kept apart from the rest of a proposal's values. */
export const OPINION_KEYS = ["notes", "stakeholderViews"] as const;

const text = (value: unknown): string => (typeof value === "string" ? value : "");

/** The values a stored proposal holds, or none when the text does not parse as an object. */
export function valuesOf(stored: unknown): ProposedValues {
  try {
    const parsed: unknown = JSON.parse(text(stored));
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as ProposedValues) : {};
  } catch {
    return {};
  }
}

/** Whether a source's item fits what the table keeps. */
function fits(item: ProposedItem): boolean {
  return Object.keys(item.proposedValues).length <= MOST_PROPERTIES
    && JSON.stringify(item.proposedValues).length <= MOST_VALUES_CHARACTERS
    && item.sourcePassage.length <= MOST_PASSAGE;
}

/**
 * The person already in the hub that a proposed person is, as the reader may open them: the same full name, and exactly one such
 * person. ASSUMPTION: the transcript seldom names an organisation, so FS-REG-02's name-and-organisation rule is asked by name alone; two
 * people of one name are no match, because a wrong link is worse than none.
 */
export async function linkToOf(reader: RegisterReader, values: ProposedValues): Promise<{ ok: true; id?: string } | { ok: false; failure: ConnectorFailureResult }> {
  const given = text(values.givenName);
  const family = text(values.familyName);
  if (given.trim() === "" || family.trim() === "") return { ok: true };
  const read = await reader.listAll("person", { where: { familyName: family.trim() }, fields: ["fullName"] }, 1);
  if (!read.ok) return { ok: false, failure: read.failure };
  const wanted = normalised(`${given} ${family}`);
  const same = read.value.rows.filter((row) => normalised(row.fullName) === wanted);
  return same.length === 1 ? { ok: true, id: same[0].id } : { ok: true };
}

/** The create writes of the proposals the source gave: each open, in the session's scope and level. */
export function proposalWrites(session: StoredRecord, items: readonly ProposedItem[], links: ReadonlyMap<ProposedItem, string>): { writes: ChangeSetWrite[]; ids: string[] } {
  const kept = items.filter(fits).slice(0, MOST_PROPOSALS_PER_REQUEST);
  const ids = kept.map(() => randomUUID());
  const writes = kept.map((item, position): ChangeSetWrite => ({
    action: "create", table: "session-proposal", id: ids[position],
    fields: {
      knowledgeSession: session.id, proposalKind: item.proposalKind, proposedValues: JSON.stringify(item.proposedValues), sourcePassage: item.sourcePassage,
      status: "open", scope: text(session.scope), sensitivity: text(session.sensitivity),
      ...(links.has(item) ? { linkTo: links.get(item) } : {}),
    },
  }));
  return { writes, ids };
}

/** The opinion keys a reader may not see: those of the interaction fields hidden from them. Only an interaction proposal holds any. */
export function maskedKeysOf(kind: unknown, values: ProposedValues, hiddenInteractionFields: readonly string[]): string[] {
  if (kind !== "interaction") return [];
  return OPINION_KEYS.filter((key) => Object.hasOwn(values, key) && hiddenInteractionFields.includes(key));
}

/** The view of one proposal (contract SessionProposal): a masked value is left out and named in `maskedFields`. */
export function proposalView(row: StoredRecord, hiddenInteractionFields: readonly string[], linkToName?: string) {
  // A reader without the column profile is given the whole column as null (F-006 FR-010): they are shown none of the values, and told so.
  const columnHidden = row.proposedValues === null || row.proposedValues === undefined;
  const values = valuesOf(row.proposedValues);
  const masked = columnHidden ? ["proposedValues"] : maskedKeysOf(row.proposalKind, values, hiddenInteractionFields);
  const shown = Object.fromEntries(Object.entries(values).filter(([key]) => !masked.includes(key)));
  return {
    id: row.id,
    version: row.version,
    proposalKind: row.proposalKind,
    proposedValues: shown,
    sourcePassage: text(row.sourcePassage),
    ...(text(row.linkTo) === "" ? {} : { linkTo: row.linkTo, ...(linkToName === undefined ? {} : { linkToName }) }),
    status: row.status,
    aiSuggested: true as const,
    maskedFields: masked,
  };
}
