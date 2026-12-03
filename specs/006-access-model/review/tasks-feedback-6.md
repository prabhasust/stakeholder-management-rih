# tasks gate feedback #6

Tasks feedback 5 (product owner, also tech lead and architect under WVR-001). Not approved: one blocking finding. The pass-5 reviewer's fix is accepted as decided. Apply it exactly, and change nothing else. The 8 plan documents are re-approved at this gate.

1. Alias profiles (T031 (c), analysis.md L18, G4 pack L58):
   - 001: se_lead, network, sensitive, profile true.
   - 002: se_lead, network, restricted, profile true.
   - 004: se_lead, both team scopes, restricted, profile true. Drop "or data_steward" from 001, 002 and 004.
   - 005: executive (a business-view role outside columnProfileRoles that only reads), network, sensitive, profile false.
   - 006: support_admin, no scope, hubWideClearance general, profile false. Record the change from the old row's true and why it is harmless: no test needs 006's column profile, and only mock-shared-extensions.test.ts:24 pins it, which T031 (d) rewrites.
   "Matches" means the user's role set includes the profile's role.
2. T029: the directory generator places at least one account for each of the six alias profiles (test configuration, A-04).
3. T024: add a failing test that each alias profile has a matching seeded user after generation, so a gap shows in Phase 3, not at T031.
4. T031 (f): sys-001 is regenerated with the eight team groups and is part of the T031 commit, at 2.3.0. T035 then raises the pack version to 2.4.0 without changing membership. Fix T046 and data-model section 11 to match.
