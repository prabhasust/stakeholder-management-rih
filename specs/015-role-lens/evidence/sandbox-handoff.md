# F-015 sandbox hand-off (T044)

**Ready for review.** For a person with the UST tenant or a vendor test system. Everything F-015 was built and tested against is the records mock, in simulated mode, with synthetic data. A mock applies a copy of the access rules: it is **early warning, never proof** (AGENTS.md, threat T-14). This note says what a person must run in sandbox mode and what stays unproven until they do. No connector is set to `live`; nothing here signs in to a client tenant.

## What the mock result does and does not show

| Claim | Evidence in this repository (**Observed**, simulated) | Stays **unproven** until |
|---|---|---|
| A role suggestion is as hidden as the stricter of its interaction and its person (RS-31, FR-014, T-07, T-08, T-17, T-19) | `tests/security/rs21-suggestion-access.test.ts`, `rs21-scope-change.test.ts`, `tests/contract/record-store-contract.test.ts` on the records mock | **DEC-F015-03**: the security lead reviews the real Dataverse row-level rule for `srih_aisuggestion` and a person runs the same cases in sandbox. Until then the G5 pack shows RS-31 as "early warning only". |
| The hidden-people question for a role-less link answers yes or no only (`HasHiddenLinksWithoutRole`, FR-012, T-12) | `tests/system/role-lens-confirm.test.ts`, `role-lens-faults.test.ts` against the mock's `hasHiddenLinks` | **DEC-F015-02**: the real store answers the second yes or no without returning a name, id or count; a person runs RL-CAPTURE-LINKED-HIDDEN and RL-DRAFT-HIDDEN-ROLELESS in sandbox and reads the reply and the store's own log. |
| A lens reads only links the user may open (FR-009, FR-010, T-02, T-03) | `role-lens-answer-key.test.ts`, `role-lens-canary-sweep.test.ts`, the probe (`npm run probe`, all attempts refused) | The same sweep run against the real store as each seeded sandbox user. The mock's copy of the rules can differ from the store's. |
| The scope or sensitivity change keeps RS-31 for suggestions that move | `rs21-scope-change.test.ts` on the mock | **No route exists until F-049.** The action is in the connector (`changeScopeAndSensitivity`) and tested; no screen or door calls it yet. Nothing in sandbox can exercise it end to end until F-049 adds the route. |
| The contract tests give the same answers in simulated and sandbox mode | simulated only | A person runs the contract tests for CON-08 with the sandbox settings and compares them with the simulated run (parity). Any difference is a finding for the mock, not for the test. |
| Access rules, AI behaviour and report security | not provable on a mock | Evidence comes **from real services only**. No AI model runs in F-015: suggestions are rows already in the store; the "AI suggested" mark and the outcome record are what is built. |

## What a person runs in sandbox mode

1. Start the system in sandbox mode with the UST tenant or vendor test system (a person's action; an agent does not sign in).
2. Load the synthetic pack 2.21.0 or later into the sandbox store (`npm run generate` makes it; the sandbox load is a person's step).
3. Run these suites against the sandbox settings and keep each result as **Observed (sandbox, run by a person)**:
   - `tests/contract/record-store-contract.test.ts` (the `suggestedPerson` column, RS-31 refusals).
   - `tests/security/rs21-suggestion-access.test.ts` and `tests/security/role-lens-canary-sweep.test.ts`.
   - `tests/system/role-lens-confirm.test.ts` (the hidden role-less link).
   - `npm run probe` for the seven lens doors.
4. Read the access log for one confirm and one save with decided suggestions: who, when and the request id are on the entries (NFR-DAT-01).
5. Role suggestions are written by the AI Suggestion log writer, not by the user (DEC-F015-COORD-02): in the writer's T-SBX-03 run
   (F-020), also create a role suggestion (target `interaction:<id>`, field `roles`, a person) and set its outcome with the user and
   the time, and confirm the real store refuses the same writes from a user token. `tests/integration/role-suggestion-log-writer.test.ts`
   is the mock's early warning only. Until then `setAiSuggestionOutcomes` is `unavailable` outside simulated mode, so a save with
   decided suggestions cannot be used in sandbox.
6. Record the results next to the G5 pack. Only then may the pack drop "early warning only" for RS-31.

## What this note does not do

It does not approve DEC-F015-02 or DEC-F015-03, set any connector to `live`, or record the owner's acceptance of the screens (SC-007), which is theirs before G5.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| specs/015-role-lens/threat-model.md | as in the feature folder | not computed |
| specs/015-role-lens/plan.md | as in the feature folder | not computed |
| specs/015-role-lens/implementation-notes.md | round 7 | not computed |
