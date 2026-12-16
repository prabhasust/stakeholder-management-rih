# F-022 sandbox hand-off (T071): what only a person in sandbox can show

**Status:** Ready for review. **Nothing in this note was run.** The build session had no tenant and no sandbox; every result in
`implementation-notes.md` is from the records mock and the other mocks (simulated mode). A mock applies a copy of the access rules: early warning, never proof
(AGENTS.md). A person runs each item below in sandbox mode (the UST tenant or a vendor test system) and records the result in the G5 pack or a later pack.

## 1. The real store (DEC-F022-05)

| # | What to show | Why a mock cannot | Plan / test id |
|---|---|---|---|
| 1 | RS-20 to RS-26 exist in Dataverse as `contracts/record-store-delta.md` §4 says: audience rule on versions and never-approved positions (RS-20), the three position actions (RS-21 to RS-24), issue–interaction rows seen only with both ends (RS-25), return reasons never read signed-in (RS-26). **Numbering:** RS-20 to RS-26 are already taken by another meaning in the repository; the renumbering is held (coordinator ruling) and the mismatch is recorded in `implementation-notes.md`. | The mock copies the rules. | T-CON-01, T-CON-04 |
| 2 | Whether the real store honours `If-Match` on a bound action, and how an access team per row narrows who can see a position's rows. | A mock has no row-level team model. | DEC-F022-05, R-22-01 |
| 3 | The tamper test against the real store: a direct write to a locked approved version, a version's wording by someone who is not its author, a forged `positionEvent` in a `LogDetail`. Each is refused and logged. | Early warning only in the mock. | T-TAMPER-01, SC-006 |
| 4 | The record of a refused direct write and of a refused action call (the T-AUDIT-02 case list). **A condition of lifting the refusal outside simulated mode** (`record-store-delta.md` §4) and of SC-009. | The mock writes these entries itself; the real store must match. | T-AUDIT-02, SC-009 |
| 5 | `T-CON-01` and `T-CON-02` (connector contract and parity suites) run against the real store. | Mock parity is not proof. | T-CON-01, T-CON-02 |

## 2. Ring-fencing on real services

Run `npm run probe` (and the F-006 ring-fence suites) against sandbox with users of both team scopes and the three clearance levels. The canary phrase
`plum lighthouse register 0141` (issue ML-107, position ML-210) must reach no user outside Retail-facing by any door in
`mocks/ring-fence-probe/door-registry.ts` (`issue-*`, `library*`, `position-page`, `eligible-approvers`). **Not run here:** `npm run probe` needs a started
system, which stops at the GEN-034 review record. The in-process sweep (`tests/security/f022-ring-fence.test.ts`) passes against the mock only.

## 3. The real assistant

Ask the real Copilot Studio assistant (CR-F022-12, AQ-F022-01 to -06) as an author: it must leave out Draft, In review, Discarded and never-approved
content and retired positions, and quote only the current approved version (SCK-08). The mock assistant (`mocks/assistant/rules.ts`) passes the same
cases (Observed in `tests/integration/f022-ask*.test.ts`); it is not evidence for the real one.

## 4. Capacity

The request total at 200 users against the platform request limit with 50% headroom (NFR-PERF-10; `nfr-verification-plan.md`) is **Inferred** from the
per-door budgets, and those budgets are currently exceeded by six doors (see `implementation-notes.md`, T065–T068). Measure it in sandbox after the tech
lead decides the budgets. The load run itself belongs to the end-to-end pass (F-036).

## 5. The three open conflicts (G02), for the product owner

1. ML-202: submit by a non-owner author. The answer key says 409, the rights say 403.
2. ML-203: the blind discard by the owner of a position whose draft is unseen. The key says 409 `version_open`, the contract says 403.
3. ML-202: an author setting their own Draft aside. The key says 200, the store rule `mayUpdatePosition` (an Engager may update only their own positions) says 403.

## 6. Plan documents touched by this feature's build (for re-approval at the code gate)

`specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json`, `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json`,
`specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json`, `specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json`,
`specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml`. The records mock's as-built rules match `record-store-delta.md` §3
as far as the tests show; no difference was found, and §5 was not edited.

## Fails closed outside simulated mode (pr-feedback-2, ruling 4)

Every F-022 door answers 503 outside simulated mode. This is accepted as built: it fails closed. A person running sandbox mode should expect 503 from the issue and library doors until the real store of section 1 is connected, and should not read it as a fault.
