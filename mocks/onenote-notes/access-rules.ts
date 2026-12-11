// The notes mock's copy of the access rules (notes-mock.md ON-01 to ON-04). Early warning only, never proof (AGENTS.md):
//   ON-01 a notebook, section or page goes only to a seeded user in its permitted viewers; anyone else is told "not found";
//   ON-02 the notebook list gives each user the role the seed holds for them (Owner, Contributor or Reader);
//   ON-03 only a token this mock issued for a live run, of kind `delegated` (the Outlook mocks' helper, one copy);
//   ON-04 every route is under /me (the server's route table).
export { isDelegatedKind, seededUserIds } from "../outlook-mail/access-rules";

export type NotebookRole = "Owner" | "Contributor" | "Reader" | "None";

/** ON-01: a page is readable by its permitted viewers only. */
export function canSeePage(userId: string, viewers: readonly string[]): boolean {
  return viewers.includes(userId);
}

/** ON-01: a notebook is reachable by anyone the seed gives a role, or who may read one of its pages. */
export function canSeeNotebook(userId: string, roles: Readonly<Record<string, NotebookRole>>, pages: ReadonlyArray<{ viewers: readonly string[] }>): boolean {
  return Object.hasOwn(roles, userId) || pages.some((page) => canSeePage(userId, page.viewers));
}

/** ON-02: the seed's role for this user; a viewer the seed gives no role reads as a Reader, as a shared notebook does. */
export function roleOf(userId: string, roles: Readonly<Record<string, NotebookRole>>): NotebookRole {
  return Object.hasOwn(roles, userId) ? roles[userId] : "Reader";
}
