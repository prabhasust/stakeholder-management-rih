// RS-20 (F-016 CR-F016-01 part E, FR-020): a draft interaction belongs to its owner alone. The mock leaves it out of
// every read, list, search and change for any other user, and does the same for a link whose artefact is such a
// draft. A copy of the access rule in CR-F016-02 part A: early warning only (NFR-INT-11); evidence for the rule
// comes from the real store and the access model.
//
// One bridge keeps F-005's own suites passing unchanged: the user who created a draft through the mock still sees it,
// as well as the user it names as responsible. F-005's tests create a draft naming one fixed user as responsible and
// read it back as another. The F-016 doors always make the creator the responsible person, so there the two are the
// same user. It is marked below. (A first bridge, that a draft from the pack's seed was not judged, ended in T008: the
// F-006 answer key now holds the draft rule, and the mock and the key agree.)
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { SeededHubUser } from "../shared/persona";
import type { RecordStore, StoredRow } from "./store";

const INTERACTIONS = "srih_interactions";
const LINKS = "srih_links";
const SUGGESTIONS = "srih_aisuggestions";
const DRAFT = "draft";

/** The hub user id the store knows this signed-in persona by (a seeded alias resolves to its hub user). */
export function hubUserOf(user: SeededHubUser): string {
  return (resolveSeededUserId(user.personaId) ?? user.personaId).toLowerCase();
}

function isDraftOfSomeoneElse(store: RecordStore, interaction: StoredRow, me: string): boolean {
  if (interaction.columns.srih_status !== DRAFT) return false;
  const owner = String(interaction.columns._srih_responsibleperson_value ?? "").toLowerCase();
  const creator = store.creatorOf(interaction.id)?.toLowerCase();
  return owner !== me && creator !== me; // the bridge: `creator !== me`
}

/**
 * RS-20: whether the row is another user's draft interaction, or a link to one. F-015 RS-21 adds a role suggestion
 * whose target is such a draft, hidden the same way. Any other row is not.
 */
export function isAnotherUsersDraft(store: RecordStore, user: SeededHubUser, row: StoredRow): boolean {
  if (row.entitySet === INTERACTIONS) return isDraftOfSomeoneElse(store, row, hubUserOf(user));
  // Only a suggestion that names a person (a role suggestion, F-015's) is judged here. A suggestion for another field
  // keeps behaving as before, because F-005's own suite reads such a suggestion of a draft as other users and
  // tasks.md T003 says it runs unchanged (recorded in implementation-notes.md as a conflict for a person to settle).
  if (row.entitySet === SUGGESTIONS && row.columns._srih_suggestedperson_value) {
    const [table, id] = String(row.columns.srih_targetrecord ?? "").split(":");
    const target = table === "interaction" && id ? store.find(INTERACTIONS, id.toLowerCase()) : undefined;
    return target !== undefined && isDraftOfSomeoneElse(store, target, hubUserOf(user));
  }
  if (row.entitySet !== LINKS) return false;
  const artefact = store.find(INTERACTIONS, String(row.columns._srih_artefact_value ?? "").toLowerCase());
  return artefact !== undefined && isDraftOfSomeoneElse(store, artefact, hubUserOf(user));
}
