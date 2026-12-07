# G5 pack: 014-stakeholder-register-and-organisation, prepared by agent for human review

**Blocked**: a partial implementation. 14 of the 40 tasks are done (T001 to T014).

The run stopped after T014, as T014 says to. The start command now refuses the regenerated identity seed **GEN-012** until a person records its review. T015 to T040 all test through the started system. The stop note is `governance/stops/2026-12-05-014-seed-review.md`.

Nothing is committed, pushed or opened as a PR (`prompts/implement-guardrails.md`).

## 1. What you are approving (first 12 characters of SHA-256)

| File | Hash |
|---|---|
| `specs/014-stakeholder-register-and-organisation/tasks.md` (ticks only) | 49ec1d106f26 |
| `specs/014-stakeholder-register-and-organisation/implementation-notes.md` | 6bbde8d6e683 (before this pack was written) |
| `data/synthetic/config/register-plan.json` | 5bfd36d4e60c |
| `data/synthetic/register-items.ts` | d6e8b1c58879 |
| `data/synthetic/register-answer-key.ts` | 07a9494715c1 |
| `data/synthetic/generate-pack.ts` | 26c4f9e62df8 |
| `data/synthetic/answer-key/register-answer-key.json` | 90b85bfff6ce |
| `data/synthetic/seeds/sys-006.json` (pack 2.6.0) | ea1420e88eee |
| `data/synthetic/seeds/sys-001.json` (GEN-012, review pending) | d548438a6e28 |
| `connectors/entra-directory/graph-mapping.ts` | 50fe23921e80 |
| `packages/access-model/decide-action.ts` | 1dc6eb51d1fd |
| `apps/web/src/shared/shell/feature-pages.ts` | a442be2672db |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (1.3.0) | 1a1c4d33f5b3 |

The full list of changed files is `git status` on `sdd/F-014`. Every file is named in `implementation-notes.md`, under "How to read this change", the Progress table, and the "Changes to another feature's files" tables.

## 2. Summary in five lines

- **First run (T001–T003, T005, T007, T009):**
  - CON-08 and the records mock gain change sets, history values, the hierarchy, `In`, and the directory sync's upsert.
  - No role may change an internal person.
- **T004, T008 (CR-F014-02):** CON-01 reads `businessPhones` and `department` only when asked (`{ workContact: true }`). The identity seed gives each Evo-Sim account a unit. No phone is seeded (D-001).
- **T006, T010 (CR-F014-06 A):** a Data Steward may `approve` (confirm) an unverified organisation or person, and nothing else. Both copies of the rule and the F-006 key agree.
- **T011, T012 (CR-F014-03):** a feature registers its pages with the shell. Stakeholders and Organisations are now built items. F-010's "not ready yet" example moved to Priority map.
- **T013, T014 (pack 2.6.0):**
  - 36 organisation records and 40 external people, from the reference file and the government cast.
  - Every FR-030 case, checked on the generated rows.
  - A register answer key with 37 cases, written before the items and logged.
  - Two builds are byte-identical, and validate and reconcile pass.

## 3. Trace coverage

The tests cover FR-001 to FR-004 (shell parts), FR-010 to FR-012, FR-014, FR-020, FR-021, FR-023 to FR-025, FR-028 to FR-033, and every SYN and SIM-DAT ID of T013 (`traceability.md`).

`check_traceability.py --stage implement`: **FAILED**. 16 requirements have no test yet; the first run had 25. Each one belongs to an open task (T015 onward); they are listed in the notes.

## 4. Review results

No E-review has been run on this code. A builder never arranges its own review (A1 rule 11).

## 5. Assumptions and open questions

The `ASSUMPTION:` entries are in `implementation-notes.md`, under "Decisions taken by default" and beside each table of changes to other features' files. Owner: tech lead at G5. Read these first:

- **T014 counts:** 36 organisations (ACT Government, 10 stakeholder organisations and 25 units). The client is left out.
- **T014 internal people:** F-005's two existing internal people are kept. FR-029 says earlier items stay; data-model §2 says the seed holds no internal person of its own. **This conflict needs a decision.**
- **T014 hierarchy:** "top organisation" stops at the first ancestor the user may not open.
- **T014 answer-key outcomes the spec does not state:** the most restrictive outcome was chosen each time.
- **T011/T012:** a hidden item's sub-path stays **refused** (F-010 FR-030) rather than "not found".
- **T004/T008:** the work-contact fields are opt-in, and no phone is seeded.

Open for a person:

1. Review the identity seed GEN-012 and write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-012.yaml`.
2. Review the F-009 change records GEN-009-R2, and settle with F-009's owner how its two byte-for-byte checks follow a pack version change.
3. Install the worktree's dev dependencies, then run lint and type check.
4. Commit the regenerated pack. T014 asks for this; the guardrails forbid it to the agent.
5. Re-approve the plan documents updated at T002 (G3 STALE is expected).

## 6. Changes since last approval

This pack replaces the first G5 pack, which covered 7 tasks. Added since then:

- T004, T006, T008, T010 to T014;
- the changes to other features' files for T008, T010, T012 and T014:
  - F-004, F-005, F-006, F-009, F-010 and F-048 contracts, extended additively;
  - pack-version pins moved from 2.5.0 to 2.6.0.

## 7. Agent self-check

| Check | Result (Observed unless noted) |
|---|---|
| build | ✔ (`npm run build`) |
| test | Partial. The T013 suites pass 41/41, plus the screening check added later. The T003 suites pass 91/91. Unit, contract and security: 3931 passed, 9 failed. Every remaining failure is one of four kinds: (a) the start refusing GEN-012; (b) the GEN-009-R2 byte checks; (c) the missing `node_modules/.bin`; (d) Bicep timeouts under the full parallel run, which pass alone. `served-contracts` was already failing and belongs to T016 |
| lint | **not run**: `./node_modules/.bin/eslint` is missing |
| type check | **not run**: `./node_modules/.bin/tsc` is missing, and a direct `tsc` call needs a permission not granted |
| security scan | not run |
| residency | ✔ (`check_residency.py`: 0 region problems, 12 unrecorded locations, warnings only) |
| graph scopes | ✔ (`check_graph_scopes.py`: 0 problems) |

Rules followed:

- No human-owned file was edited. The review records are left for a person.
- No new dependency.
- No test was deleted or skipped.
- Version pins in other features' tests were moved, each with a comment, and every check is kept.
- Synthetic data only, simulated mode only.

Stop event: G01 (seed review). No injection suspect.

## 8. Recommendation (agent's recommendation, not a decision)

**Do not pass G5 yet, as incomplete.** Review T001 to T014 now. Record the GEN-012 review, then resume the implement stage at T015.
