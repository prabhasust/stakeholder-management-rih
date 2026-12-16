// F-030 (data-model sections 3 and 4): the interactions of the time frame, newest first. History-from-records reads the same list
// (history-from-records.ts), so it can never disagree with this section. Only confirmed interactions are used; a draft is on no line (FR-008).
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { CAPS } from "../caps";
import type { BuiltLine } from "../pack-types";
import { interactionIsInFrame, linkRoleOf, type BriefingWorld } from "../subject-reads";
import { TEMPLATES } from "./line-templates";
import { byText, sourceOf } from "./sources";

const dayOf = (row: StoredRecord) => String(row.occurredAt ?? "").slice(0, 10);

/** The interactions in the time frame and role filter, newest first, at most 400 (the read cap). A person or meeting pack only. */
export function interactionsInFrame(world: BriefingWorld): StoredRecord[] {
  if (world.ask.kind !== "person" && world.ask.kind !== "meeting") return [];
  const found = new Map<string, StoredRecord>();
  for (const person of world.people) {
    for (const link of world.linksOfPerson.get(person.id) ?? []) {
      const row = world.artefacts.interaction.get(String(link.artefact));
      if (row !== undefined && interactionIsInFrame(world, row)) found.set(row.id, row);
    }
  }
  return [...found.values()].sort((first, second) => byText(String(second.occurredAt), String(first.occurredAt)) || byText(first.id, second.id)).slice(0, CAPS.read.interactions);
}

export function recentInteractionLines(world: BriefingWorld, inFrame: readonly StoredRecord[]): BuiltLine[] {
  return inFrame.map((row) => {
    const links = world.linksOfInteraction.get(row.id) ?? [];
    const people = links.flatMap((link) => {
      const person = world.contacts.get(String(link.person));
      if (person === undefined) return [];
      const role = world.roleNames.get(linkRoleOf(link));
      return [role ? `${String(person.fullName)} (${role})` : String(person.fullName)];
    });
    return {
      templateId: "INTERACTION", text: TEMPLATES.INTERACTION(dayOf(row), row.interactionType, row.subject, people),
      sources: [sourceOf("interaction", row), ...links.slice(0, CAPS.citationsPerLine - 1).map((link) => sourceOf("link", link))],
    };
  });
}
