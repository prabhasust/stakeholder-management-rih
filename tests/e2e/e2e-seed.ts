// The identity seed for the end-to-end tests (T042, F-010 FR-027): the generated, reviewed seed
// `data/synthetic/seeds/sys-001.json`, the same one `npm run start:local` uses. Until H2 the specs ran on a small
// fixture seed; now they sign in as seeded accounts picked by role (tests/helpers/shell-users.ts).
//
// The seed loader refuses the seed unless a person has recorded an approved review that matches it (F-004 FR-033,
// threat T-18). This check fails early with a plain message instead of a refusal deep inside the mock start.
import { identitySeedIsReviewed } from "../helpers/real-identity-seed";

export function assertReviewedIdentitySeed(): void {
  if (!identitySeedIsReviewed()) {
    throw new Error(
      "The identity seed data/synthetic/seeds/sys-001.json has no approved review record that matches it " +
        "(governance/approvals/004-sign-in-with-entra/directory-review-<generationId>.yaml). The end-to-end tests need it.",
    );
  }
}
