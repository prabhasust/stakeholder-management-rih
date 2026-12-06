// RS-20 (F-016 CR-F016-01 part E, FR-020): a draft interaction belongs to its owner alone. The mock leaves it out of
// every read, list, search and change for any other user, and does the same for a link whose artefact is such a
// draft. A copy of the access rule in CR-F016-02 part A: early warning only (NFR-INT-11); evidence for the rule
// comes from the real store and the access model.
//
// Two bridges keep F-005's own suites passing unchanged until the pack and the access answer key are rebuilt under the
// draft rule (T008, T011, T012). Both are marked below and are removed then.
//  1. A draft that came from the pack's seed is not judged. Pack 2.7.0 holds 28 drafts whose `viewers` ignore drafts,
//     and F-005's T-ID-02 compares the mock's lists with them.
//  2. The user who created a draft through the mock still sees it, as well as the user it names as responsible. F-005's
//     tests create a draft naming one fixed user as responsible and read it back as another. The F-016 doors always
//     make the creator the responsible person, so there the two are the same user.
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

function isDraftOfSomeoneElse(store: RecordStore, interaction: StoredRow, me: string): boolean {
  if (interaction.columns.srih_status !== DRAFT) return false;
  if (store.isSeeded(interaction.id)) return false; // bridge 1
  const owner = String(interaction.columns._srih_responsibleperson_value ?? "").toLowerCase();
  const creator = store.creatorOf(interaction.id)?.toLowerCase();
  return owner !== me && creator !== me; // bridge 2: `creator !== me`
}

/** RS-20: whether the row is another user's draft interaction, or a link to one. Any other row is not. */
export function isAnotherUsersDraft(store: RecordStore, user: SeededHubUser, row: StoredRow): boolean {
  if (row.entitySet === INTERACTIONS) return isDraftOfSomeoneElse(store, row, hubUserOf(user));
  if (row.entitySet !== LINKS) return false;
  const artefact = store.find(INTERACTIONS, String(row.columns._srih_artefact_value ?? "").toLowerCase());
  return artefact !== undefined && isDraftOfSomeoneElse(store, artefact, hubUserOf(user));
}
