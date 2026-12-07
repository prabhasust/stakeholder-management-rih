// F-016 T050 (FR-011, SC-001): the interactions the access probe asks for as one seeded user: ones that user may not
// open. The probe's two doors by interaction id are asked for nothing else. Test-only (it reads the seed).
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import type { RecordDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { seedTable, userMayOpen, type SeedRow } from "./register-doors";

const interactions = (): SeedRow[] => [...new Map(seedTable("srih_interactions").map((row) => [row.id, row])).values()];

/** A subject only one seeded interaction has, so finding it in a reply means finding that interaction. */
const hasOwnSubject = (row: SeedRow): boolean =>
  interactions().filter((other) => other.row.srih_subject === row.row.srih_subject).length === 1;

const targetOf = (row: SeedRow): RecordDoorTarget => {
  const subject = String(row.row.srih_subject);
  return { table: "interaction", id: row.id, phrases: [row.id, subject], searchTerm: subject.slice(0, 40), nameField: "subject" };
};

/**
 * Up to two interactions hidden from the user by team or level (one that has a source first, so the source door has
 * something it could leak) and one draft of another user. Empty when the user may open everything.
 */
export function hiddenInteractionTargets(user: string): RecordDoorTarget[] {
  // A plan may name a user by an alias; the seed holds the hub user id.
  const hubUserId = resolveSeededUserId(user) ?? user;
  const distinct = interactions().filter(hasOwnSubject);
  const outOfReach = distinct.filter((row) => !userMayOpen(hubUserId, row));
  const withSource = outOfReach.filter((row) => Boolean(row.row.srih_sourcelink));
  const withoutSource = outOfReach.filter((row) => !row.row.srih_sourcelink);
  const othersDraft = distinct.find((row) => row.row.srih_status === "draft" && row.row._srih_responsibleperson_value !== hubUserId);
  return [...[...withSource, ...withoutSource].slice(0, 2), ...(othersDraft ? [othersDraft] : [])].map(targetOf);
}
