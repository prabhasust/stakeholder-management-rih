// F-022 T028 (FR-005, FR-011; FS-DM-04, FS-DM-05; research R-11): the role filter over links, shared so the issue list, the library
// and the role lens (F-015) do not each write their own. A link has one role, and the role's side matches the person's type.
// The links given are the ones the viewer may open (the store drops the others), so a hidden link never gives an item a role.
export type RoleSide = "stakeholder" | "client";

/** An external person has a stakeholder role; an internal person (a colleague) has a client role (FS-DM-04). */
export const sideOfPerson = (personType: unknown): RoleSide => (personType === "internal" ? "client" : "stakeholder");

/** The artefacts (issues, positions) that hold at least one of these links with this role: "has role X". */
export function issueIdsWithRole(links: ReadonlyArray<{ artefact: string; role: unknown }>, roleId: string): Set<string> {
  return new Set(links.filter((link) => link.role === roleId).map((link) => link.artefact));
}
