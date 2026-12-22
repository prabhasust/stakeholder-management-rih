// F-030 (data-model sections 3 and 4, "Key contacts"): the people to know and who owns the relationship. A person's roles come from
// that person's own links (D2): a role belongs to a link, never to the person. With a role filter a contact is kept only when one of
// their links carries a chosen role. An unverified person is listed with a marker and drawn on by no other line (FR-008).
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { CAPS } from "../caps";
import type { BuiltLine } from "../pack-types";
import { linkRoleOf, type BriefingWorld } from "../subject-reads";
import { TEMPLATES } from "./line-templates";
import { byText, sourceOf } from "./sources";

const isVerified = (row: StoredRecord) => row.verified !== false;

/** The newest link of each role, newest role first. A map built from the sorted list would keep the oldest, so each role is taken once. */
function newestLinkPerRole(links: readonly StoredRecord[]): StoredRecord[] {
  const newestFirst = [...links].sort((first, second) => byText(String(second.linkDate ?? ""), String(first.linkDate ?? "")) || byText(second.id, first.id));
  return newestFirst.filter((link, at) => newestFirst.findIndex((other) => linkRoleOf(other) === linkRoleOf(link)) === at);
}

function contactLine(world: BriefingWorld, person: StoredRecord): BuiltLine | undefined {
  const links = world.linksOfPerson.get(person.id) ?? [];
  const chosen = world.ask.roleIds.map((role) => role.toLowerCase());
  if (chosen.length > 0 && !links.some((link) => chosen.includes(linkRoleOf(link)))) return undefined;
  const used = newestLinkPerRole(links).slice(0, CAPS.citationsPerLine - 1);
  const roles = used.map((link) => world.roleNames.get(linkRoleOf(link))).filter((name): name is string => name !== undefined && name !== "");
  return {
    templateId: "KC-PERSON",
    text: TEMPLATES["KC-PERSON"](person.fullName, person.positionTitle, roles),
    sources: [sourceOf("person", person), ...used.map((link) => sourceOf("link", link))],
    ...(isVerified(person) ? {} : { marker: "unverified" as const }),
  };
}

function ownerLines(world: BriefingWorld, stakeholder: StoredRecord, name: string): BuiltLine[] {
  return world.assignments
    .filter((row) => row.stakeholder === stakeholder.id)
    .sort((first, second) => byText(String(first.assignmentType), String(second.assignmentType)) || byText(first.id, second.id))
    .map((row) => ({
      templateId: "KC-OWNER",
      text: TEMPLATES["KC-OWNER"](world.ownerName(String(row.internalUser)), String(row.assignmentType), name),
      sources: [sourceOf("relationship-assignment", row)],
    }));
}

export function keyContactLines(world: BriefingWorld): BuiltLine[] {
  const personName = (person: StoredRecord) => String(person.fullName ?? "");
  const byNameThenId = (first: StoredRecord, second: StoredRecord) => byText(personName(first), personName(second)) || byText(first.id, second.id);
  const aboutPeople = world.ask.kind === "person" || world.ask.kind === "meeting";
  const contacts = [...(aboutPeople ? world.people : world.subjectContacts)].sort(byNameThenId);
  const lines = contacts.flatMap((person) => contactLine(world, person) ?? []);
  if (aboutPeople) return [...lines, ...world.people.flatMap((person) => ownerLines(world, person, personName(person)))];
  if (world.ask.kind === "organisation") return [...lines, ...ownerLines(world, world.subject, String(world.subject.name ?? ""))];
  return lines;
}
