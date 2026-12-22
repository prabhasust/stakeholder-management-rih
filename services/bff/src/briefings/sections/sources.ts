// F-030 (data-model sections 3 and 4): small helpers every section builder uses: how a record becomes a source, which records a
// person is linked to, and the sort orders. No builder reads a record; they all work from the `BriefingWorld`.
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import type { Source, SourceTable } from "../pack-types";
import type { ArtefactTable, BriefingWorld } from "../subject-reads";

const text = (value: unknown): string => (typeof value === "string" ? value : value === undefined || value === null ? "" : String(value));

/** The words a citation shows for a record (at most 300 characters). */
export function titleOf(table: SourceTable, row: StoredRecord): string {
  const named = (() => {
    switch (table) {
      case "person": return text(row.fullName);
      case "organisation": return text(row.name);
      case "interaction": return text(row.subject);
      case "position-version": return `Version ${text(row.versionNumber)}`;
      case "assessment": return `Assessment of ${text(row.assessedOn).slice(0, 10)}`;
      case "relationship-assignment": return "Relationship owner assignment";
      case "link": return "Link";
      default: return text(row.title);
    }
  })();
  return named.slice(0, 300);
}

export function sourceOf(table: SourceTable, row: StoredRecord): Source {
  return {
    table, id: row.id, title: titleOf(table, row),
    sensitivity: typeof row.sensitivity === "string" ? row.sensitivity : undefined, scope: typeof row.scope === "string" ? row.scope : undefined,
  };
}

/** Text order that does not depend on the machine's language settings. */
export const byText = (first: string, second: string): number => (first < second ? -1 : first > second ? 1 : 0);
export const byTitleThenId = (first: StoredRecord, second: StoredRecord, titleField = "title"): number =>
  byText(text(first[titleField]), text(second[titleField])) || byText(first.id, second.id);

/** The records of one kind that the pack's people are linked to, each once, with the first link that reaches it (in link id order). */
export function linkedTo(world: BriefingWorld, table: ArtefactTable): Array<{ row: StoredRecord; link: StoredRecord }> {
  const found = new Map<string, { row: StoredRecord; link: StoredRecord }>();
  for (const person of world.people) {
    for (const link of world.linksOfPerson.get(person.id) ?? []) {
      const row = world.artefacts[table].get(String(link.artefact));
      if (row !== undefined && !found.has(row.id)) found.set(row.id, { row, link });
    }
  }
  return [...found.values()];
}

/** Whether the pack is about people: a person, or a meeting's matched invitees. The sections that follow a person's links apply only then (data-model section 3). */
export const isPersonPack = (world: BriefingWorld): boolean => world.ask.kind === "person" || world.ask.kind === "meeting";

/** A status that counts as closed for risks and issues: compared with the word `closed`, whatever its case (A-11). */
export const isClosed = (row: StoredRecord): boolean => text(row.status).toLowerCase() === "closed";
