// Valid canonical records for the F-005 connector tests: each holds every field its table requires on create.
// All values are invented. A test overrides the fields it cares about.
import { randomUUID } from "node:crypto";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";

type Fields = Record<string, unknown>;

/** The hub user row of SEED-USER-004 (an alias, F-006 T031 (e)), who may see every scope and sensitivity. */
export const EXECUTIVE_USER_ID = resolveSeededUserId("SEED-USER-004")!;

const common = (overrides: Fields): Fields => ({
  scope: "network", sensitivity: "general", responsiblePerson: EXECUTIVE_USER_ID, ...overrides,
});

export const sample = {
  interaction: (overrides: Fields = {}): Fields => common({
    subject: "Synthetic meeting", interactionType: "meeting", occurredAt: "2026-12-01T00:00:00.000Z", status: "draft", ...overrides,
  }),
  commitment: (overrides: Fields = {}): Fields => common({
    // F-021 CR-F021-01 part B: a commitment is created with a due date and one status from the list.
    title: "Synthetic commitment", madeBy: "client", dueDate: "2026-12-15", status: "open", ...overrides,
  }),
  // F-022 CR-F022-02: an issue is created with a state of play.
  issue: (overrides: Fields = {}): Fields => common({ title: "Synthetic issue", issueType: "issue", stateOfPlay: "Synthetic state of play", ...overrides }),
  risk: (overrides: Fields = {}): Fields => common({ title: "Synthetic risk", ...overrides }),
  position: (overrides: Fields = {}): Fields => common({ title: "Synthetic position", ...overrides }),
  organisation: (overrides: Fields = {}): Fields => common({ name: "Synthetic Agency", ...overrides }),
  person: (overrides: Fields = {}): Fields => common({ givenName: "Sam", familyName: "Synthetic", personType: "external", ...overrides }),
} as const;

/** A keyword that no seeded record holds, so a search for it finds only what a test planted. */
export function uniqueKeyword(prefix = "Zebrafish"): string {
  return `${prefix}${randomUUID().replaceAll("-", "").slice(0, 10)}`;
}
