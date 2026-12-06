// The register's addresses (F-014 UI routes; CR-F014-03). Only a record id goes in an address: filters and keywords
// stay in the list's memory (F-013 list-view-state.ts).

export const STAKEHOLDERS_PATH = "/stakeholders";
export const ORGANISATIONS_PATH = "/organisations";
/** The create forms (UI-04): opened from the header's quick create (+). */
export const NEW_PERSON_PATH = "/stakeholders/people/new";
export const NEW_ORGANISATION_PATH = "/stakeholders/organisations/new";

const PERSON_PATH = /^\/stakeholders\/people\/([0-9a-f-]{36})$/i;
const ORGANISATION_PATH = /^\/stakeholders\/organisations\/([0-9a-f-]{36})$/i;

/** The address of one person's or organisation's record page. */
export function recordPathOf(kind: "person" | "organisation", id: string): string {
  return kind === "person" ? `/stakeholders/people/${id}` : `/stakeholders/organisations/${id}`;
}

export type RegisterPage =
  | { page: "list"; kind?: "organisation" }
  | { page: "person"; id: string }
  | { page: "organisation"; id: string }
  | { page: "new-person" }
  | { page: "new-organisation" };

/** Which register page an address shows, or undefined when the register has no page there (the shell's not found). */
export function registerPageOf(path: string): RegisterPage | undefined {
  if (path === STAKEHOLDERS_PATH) return { page: "list" };
  if (path === ORGANISATIONS_PATH) return { page: "list", kind: "organisation" };
  if (path === NEW_PERSON_PATH) return { page: "new-person" };
  if (path === NEW_ORGANISATION_PATH) return { page: "new-organisation" };
  const person = PERSON_PATH.exec(path);
  if (person) return { page: "person", id: person[1] };
  const organisation = ORGANISATION_PATH.exec(path);
  if (organisation) return { page: "organisation", id: organisation[1] };
  return undefined;
}
