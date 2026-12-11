// F-035 T018 (FR-003, FR-009, FR-010; data-model.md section 2; research R-03, R-12): the one writer of activity entries.
// `activityWriteOf` turns one change into the entry the activity table names for it, or into nothing. It gives nothing for a
// soft delete, for a change that does not belong to the record's kind, for a change with no caller, and for a change whose
// field names were all dropped. Commitment changes other than "archived" come from the commitment history, and "overdue" is
// worked out when the feed is read, so neither is written here. Field names that are `opinion` in the canonical schemas never
// reach an entry (R-12). `entrySetsOf` splits an interaction's entries into change sets of 2 to 60 writes (R-03).
import { loadTableSchema, mergedProperties, type TableSchema } from "../../../../packages/canonical-model/schemas";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { activityId } from "./activity-ids";

export type ActivityRecordTable = "person" | "organisation" | "issue" | "commitment";

export interface ActivityChange {
  recordTable: ActivityRecordTable;
  record: string;
  change: string;
  /** The revision the change creates; part of the entry's id, so a retry meets the entry already written. */
  revision: string;
  occurredOn: string;
  /** The caller. Without one nothing is written: a system entry is written only by the pack. */
  actor?: { hubUserId: string; name: string };
  /** Field names only, never values. */
  fieldNames?: readonly string[];
  newValue?: string;
  person?: string;
  ownerRole?: string;
  relatedTable?: string;
  related?: string;
  removal?: string;
}

/** The most field names one entry keeps. */
const MOST_FIELD_NAMES = 20;
/** The most writes one change set takes. */
const MOST_WRITES_PER_SET = 60;

const STAKEHOLDER_KINDS: readonly string[] = ["person", "organisation"];
const ISSUE_TEXT_FIELDS: readonly string[] = ["stateOfPlay", "description"];

/** Which changes each record kind writes here (data-model.md section 2). */
const WRITTEN_CHANGES: Record<ActivityRecordTable, readonly string[]> = {
  person: ["created", "owner-added", "owner-removed", "moved-organisation", "interaction-confirmed", "details-updated", "archived"],
  organisation: ["created", "owner-added", "owner-removed", "interaction-confirmed", "details-updated", "archived"],
  issue: ["created", "status-changed", "owner-changed", "text-updated", "stakeholder-linked", "archived"],
  commitment: ["archived"],
};

/** The names that may be shown: fields of the table, not opinion, once each, in the order given. */
export function showableNames(table: ActivityRecordTable, names: readonly string[], schemaOf: (table: TableName) => TableSchema, only?: readonly string[]): string[] {
  const properties = mergedProperties(schemaOf(table));
  const kept = names.filter((name) => {
    const property = properties[name];
    return property !== undefined && property["x-data-class"] !== "opinion" && (only === undefined || only.includes(name));
  });
  return [...new Set(kept)].slice(0, MOST_FIELD_NAMES);
}

type Fields = Record<string, string>;

/** The fields that belong to this change alone, or undefined when the change cannot be written. */
function detailsOf(input: ActivityChange, schemaOf: (table: TableName) => TableSchema): Fields | undefined {
  switch (input.change) {
    case "created":
    case "archived":
      return {};
    case "owner-added":
    case "owner-removed":
      return input.person ? { person: input.person, ...(input.ownerRole ? { ownerRole: input.ownerRole } : {}) } : undefined;
    case "moved-organisation":
      return input.related ? { relatedTable: "organisation", related: input.related } : undefined;
    case "interaction-confirmed":
      return input.related ? { relatedTable: "interaction", related: input.related } : undefined;
    case "details-updated":
    case "text-updated": {
      const only = input.change === "text-updated" ? ISSUE_TEXT_FIELDS : undefined;
      const names = showableNames(input.recordTable, input.fieldNames ?? [], schemaOf, only);
      return names.length > 0 ? { fieldNames: names.join(",") } : undefined;
    }
    case "status-changed":
      return input.newValue ? { newValue: input.newValue } : undefined;
    case "owner-changed":
      return input.person ? { person: input.person } : undefined;
    case "stakeholder-linked":
      return input.related && input.relatedTable && STAKEHOLDER_KINDS.includes(input.relatedTable) ? { relatedTable: input.relatedTable, related: input.related } : undefined;
    default:
      return undefined;
  }
}

/** The create write of one activity entry, or undefined when this change writes none. */
export function activityWriteOf(input: ActivityChange, schemaOf: (table: TableName) => TableSchema = loadTableSchema): ChangeSetWrite | undefined {
  if (!input.actor || input.removal === "soft-deleted") return undefined;
  if (!WRITTEN_CHANGES[input.recordTable]?.includes(input.change)) return undefined;
  const details = detailsOf(input, schemaOf);
  if (!details) return undefined;
  return {
    action: "create",
    table: "activity",
    id: activityId({ record: input.record, change: input.change, revision: input.revision, related: details.related, person: details.person }),
    fields: {
      recordTable: input.recordTable,
      record: input.record,
      change: input.change,
      occurredOn: input.occurredOn,
      actor: input.actor.hubUserId,
      actorName: input.actor.name,
      ...details,
    },
  };
}

export interface EntrySets<T> {
  /** Entries that fit in the interaction's own change set. */
  withInteraction: T[];
  /** Change sets of their own, to be written before the interaction's set. */
  separate: T[][];
}

/**
 * Splits an interaction's entries so every change set holds 2 to 60 writes. When the entries fit beside the interaction's own
 * writes they join its set. Otherwise they go in sets of 60, and a last set of one takes one entry from the set before it.
 */
export function entrySetsOf<T>(entries: readonly T[], interactionWriteCount: number): EntrySets<T> {
  if (entries.length === 0) return { withInteraction: [], separate: [] };
  if (interactionWriteCount + entries.length <= MOST_WRITES_PER_SET) return { withInteraction: [...entries], separate: [] };

  const separate: T[][] = [];
  for (let start = 0; start < entries.length; start += MOST_WRITES_PER_SET) separate.push(entries.slice(start, start + MOST_WRITES_PER_SET));
  const last = separate[separate.length - 1];
  const before = separate[separate.length - 2];
  // A set of one is not a valid change set: move the last entry of the set before it across, giving 59 and 2.
  if (last.length === 1 && before) last.unshift(before.pop() as T);
  return { withInteraction: [], separate };
}
