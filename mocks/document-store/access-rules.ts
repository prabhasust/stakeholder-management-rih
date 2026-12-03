// The access rules the documents mock applies, as SharePoint would through folder permissions (FR-022, data-model §5).
// Early warning, never proof: the real rule is SharePoint's, checked in sandbox mode.
//   DS-01  a user opens a folder only with its scope and a clearance at or above its level
//   DS-02  a file has no permission of its own (enforced where invite is answered, in server.ts)
//   DS-06  a DELETE needs a user who holds write in the item's folder; the service never deletes
//   DS-09  an item the user may not open is answered exactly as a missing one (enforced in server.ts)
//   DS-10  a user who may open a folder holds write there, unless the run makes them read-only there
import { SEEDED_USERS } from "../../data/synthetic/seeded-users";
import { findSeededUser } from "../shared/persona";

const LEVELS = ["general", "sensitive", "restricted"];

export interface DocumentsPersona {
  personaId: string;
  scopes: readonly string[];
  clearance: string;
  /**
   * F-006: a seeded hub user's clearance per team scope (data-model section 6). When present it decides DS-01 for that
   * scope; `clearance` then holds the user's highest level. The fixed personas have one level and leave this out.
   */
  clearanceByScope?: Readonly<Record<string, string | undefined>>;
  /** True for a persona that holds read only in every folder it may open. */
  readOnlyEverywhere: boolean;
}

// The fixed personas' access in this mock (mock-specification.md, DS-10): the test persona is a network user cleared to
// sensitive; the read-only persona may open the general folders of both scopes and holds read only.
const FIXED_PERSONAS: Record<string, DocumentsPersona> = {
  "MOCK-TEST-PERSONA": { personaId: "MOCK-TEST-PERSONA", scopes: ["network"], clearance: "sensitive", readOnlyEverywhere: false },
  "MOCK-READONLY-PERSONA": { personaId: "MOCK-READONLY-PERSONA", scopes: ["network", "retail-facing"], clearance: "general", readOnlyEverywhere: true },
};

/** The user personas a documents run issues tokens for: the seeded users and the two fixed personas. */
export function documentsPersona(personaId: string): DocumentsPersona | undefined {
  const fixed = FIXED_PERSONAS[personaId];
  if (fixed) return fixed;
  const seeded = findSeededUser(personaId);
  if (!seeded) return undefined;
  return { personaId, scopes: seeded.scopes, clearance: seeded.hubWideClearance, clearanceByScope: seeded.clearance, readOnlyEverywhere: false };
}

/** The level a persona is cleared to in one scope: its own per-scope level when it has them, else its one level. */
function clearanceIn(persona: DocumentsPersona, scope: string): string | undefined {
  return persona.clearanceByScope ? persona.clearanceByScope[scope] : persona.clearance;
}

export function fixedPersonaIds(): string[] {
  return Object.keys(FIXED_PERSONAS);
}

/**
 * The seeded users a documents run issues tokens for: the six alias ids (SEED-USER-001 to -006), as before F-006.
 * F-006 widened the records mock's users to the 44 of the identity seed; the documents mock and its answer key keep
 * the six (pr feedback 1 item B), and each alias still resolves to its seeded hub user's scopes and clearance.
 */
export function documentsUserIds(): string[] {
  return SEEDED_USERS.map((user) => user.personaId);
}

/** The folders, as `scope/level`, where the run makes a persona read-only (test-only run setting `readOnlyPersonas`). */
export type ReadOnlyFolders = Readonly<Record<string, readonly string[]>>;

/** DS-01: the persona has the folder's scope and a clearance at or above its level. */
export function mayOpen(persona: DocumentsPersona, scope: string, level: string | undefined): boolean {
  if (level === undefined) return false;
  const cleared = clearanceIn(persona, scope);
  return persona.scopes.includes(scope) && cleared !== undefined && LEVELS.indexOf(cleared) >= LEVELS.indexOf(level);
}

/** DS-10: whether the persona holds only read in a folder it may open. */
export function isReadOnlyIn(persona: DocumentsPersona, scope: string, level: string, readOnly: ReadOnlyFolders): boolean {
  return persona.readOnlyEverywhere || (readOnly[persona.personaId] ?? []).includes(`${scope}/${level}`);
}

/** DS-06 and DS-10: the persona may open the folder and holds write in it. */
export function mayWrite(persona: DocumentsPersona, scope: string, level: string | undefined, readOnly: ReadOnlyFolders): boolean {
  return level !== undefined && mayOpen(persona, scope, level) && !isReadOnlyIn(persona, scope, level, readOnly);
}

/** The reader group of a folder: it holds `read` and appears only where some persona of the run is read-only (DS-10). */
export function readerGroupOf(scope: string, level: string): string {
  return `group-${scope}-${level}-readers`;
}

/**
 * The groups a persona's token carries (the `groups` claim): for each folder it may open, the folder's own group where it
 * holds write, or the reader group where it holds read only. The connector's remove check reads these (DS-10).
 */
export function groupsOf(persona: DocumentsPersona, scopes: readonly string[], groupIdOf: (scope: string, level: string) => string | undefined, readOnly: ReadOnlyFolders): string[] {
  const groups: string[] = [];
  for (const scope of scopes) {
    for (const level of LEVELS) {
      if (!mayOpen(persona, scope, level)) continue;
      const writeGroup = groupIdOf(scope, level);
      if (!writeGroup) continue;
      groups.push(isReadOnlyIn(persona, scope, level, readOnly) ? readerGroupOf(scope, level) : writeGroup);
    }
  }
  return groups;
}

/** Whether any persona of the run is read-only in this folder, so its reader group is shown on the folder. */
export function hasReaderIn(personas: readonly DocumentsPersona[], scope: string, level: string, readOnly: ReadOnlyFolders): boolean {
  return personas.some((persona) => mayOpen(persona, scope, level) && isReadOnlyIn(persona, scope, level, readOnly));
}
