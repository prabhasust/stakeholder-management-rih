// RS-20 (F-016 CR-F016-01 part E, FR-020): a draft interaction belongs to its owner alone. The mock leaves it out of
// every read, list, search and change for any other user, and does the same for a link whose artefact is such a
// draft. A copy of the access rule in CR-F016-02 part A: early warning only (NFR-INT-11); evidence for the rule
// comes from the real store and the access model.
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { SeededHubUser } from "../shared/persona";
import type { RecordStore, StoredRow } from "./store";

const INTERACTIONS = "srih_interactions";
const LINKS = "srih_links";
const DRAFT = "draft";

/** The hub user id the store knows this signed-in persona by (a seeded alias resolves to its hub user). */
function hubUserOf(user: SeededHubUser): string {
  return (resolveSeededUserId(user.personaId) ?? user.personaId).toLowerCase();
}

function isDraftOfSomeoneElse(interaction: StoredRow, me: string): boolean {
  return interaction.columns.srih_status === DRAFT && String(interaction.columns._srih_responsibleperson_value ?? "").toLowerCase() !== me;
}

/** RS-20: whether the row is another user's draft interaction, or a link to one. Any other row is not. */
export function isAnotherUsersDraft(store: RecordStore, user: SeededHubUser, row: StoredRow): boolean {
  if (row.entitySet === INTERACTIONS) return isDraftOfSomeoneElse(row, hubUserOf(user));
  if (row.entitySet !== LINKS) return false;
  const artefact = store.find(INTERACTIONS, String(row.columns._srih_artefact_value ?? "").toLowerCase());
  return artefact !== undefined && isDraftOfSomeoneElse(artefact, hubUserOf(user));
}
