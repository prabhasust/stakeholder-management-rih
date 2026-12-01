**Ready for review** (with conditions: three small evidence tasks, T085 to T087, are appended; no behaviour is missing).

# G6 pack — F-048 Local Data Pack at Full Size and Name Screening — convergence

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/048-local-data-pack-at/tasks.md` (Phase 8: Convergence, T085 to T087) | `226b8317dca7` |
| `specs/048-local-data-pack-at/uat.md` (15 scenarios, none run) | `dd66b734c401` |

Gate state at the start: `check_gate.py --feature 048 --gate G4` reports G3 STALE for `plan.md`, `quickstart.md` and `contracts/generator-cli.md`. This is the expected case: T078 told the implementer to update exactly those files (listed in `implementation-notes.md` §Plan documents updated). A person re-approves them. Also: there is no G5 approval record and no merged G5 PR (the branch is uncommitted); I carried on because you started this run, and the G5 pack is still waiting for you.

## 2. Summary in five lines

- Every FR, NFR and acceptance scenario is **met** in the code. The one point that was open at G5 (lint and type-check not run) is closed in this session: both now run and pass.
- I appended 3 tasks, all evidence only: record the five checks and tick T084 (T085), run quickstart steps 2 to 4 and tick T078 (T086), record the CPU count (T087).
- No code is missing, contradicted or extra. No human-owned file was changed by the build.
- Two conflicts are for you, not for a task: the `oneOf` defect in `required-values.schema.json` and the `interactionType` rule (section 5).
- Nothing needs a sandbox: the feature touches no real service. People must still run the 15 UAT scenarios and do the invented-names review (NV-02).

## 3. Trace coverage

Mode for all evidence below: **simulated / local** (no tenant, no mock service in the loop; this feature is data and a checker). Labels: **Observed** = run in this session.

| ID | Status | Evidence |
|---|---|---|
| FR-001 | met | **Observed:** from `pack.json` with `jq`, 10 stakeholder organisations, 40 government people, 12 Evoenergy accounts, 150 interactions, 500 links, 20 commitments, 330 items |
| FR-002 | met | **Observed:** `npm run reconcile` every `PL-*` and `CHECK-*` line `pass`; static test `tests/security/pack-synthetic-only` passes |
| FR-003 | met | **Observed:** counted independently of the table: type 60/53/15/9/6/7, sentiment 45/75/18/12, sensitivity 120/24/6, scope 128/22 (all within 5 points of SDS §9.3) |
| FR-004 | met | Test `local-pack-build.test.ts` passes (two builds, other `TZ`/`LANG`, byte-identical). I did not re-run `npm run generate` twice by hand (UAT-03 does) |
| FR-005, FR-006, SC-001, SC-002 | met | **Observed:** reconcile exits 0, no failing line; 18 mutation tests pass in `npm test` |
| FR-007 | met | **Observed:** `CHECK-SEED-VERSION` and `CHECK-SEED-ROUTING` pass; pack version 2.0.0 |
| FR-008 to FR-013, SC-004 | met | **Observed:** `pack.json` screening: 53 names screened, 3 exact, 5 partial, 2 collision, 11 regenerated (10 rejections plus 1 pair partner); the unit and integration tests pass |
| FR-014 | met, human review pending | The tests check form and organisation; that every name is *invented* is a review at G5 (NV-02, UAT-09) |
| FR-015, FR-016 to FR-020, SC-005, SC-006 | met | **Observed:** screening record has `clearedForClientShowcase` false and status `not cleared for a client showcase`; 15 security tests, the refusal, build and leak tests pass. The "own Australian machine" rule (DEC-05) is review-only, not tested |
| NFR-001, SC-007 | met, evidence partial | Smoke test passes in `npm test`. CPU count never recorded: T087 |
| NFR-002 | met | **Observed:** security tests pass; residency and graph-scope checks pass |
| Plan decisions | met | DEC-18 recorded in `plan.md` and `generator-cli.md` (T078, partial: see T086) |
| Constitution | no violation found | Synthetic data only, Australia-only, no new package or service, no Graph scope. Checked against the build checks, not clause by clause |

Findings by gap type: missing 0, partial 3 (all evidence), contradicts 0, unrequested 0. By severity: CRITICAL 0, HIGH 0, MEDIUM 2 (T085, T086), LOW 1 (T087).

## 4. Review results

No E-review was run in this stage. The author notes (`implementation-notes.md` Hand-off item 9) say nobody but the author has reviewed the implementation.

## 5. Assumptions and open questions (owner: you, as product owner and tech lead)

1. **Schema defect.** `contracts/required-values.schema.json` uses `oneOf` for `target`; a whole number matches two options, so no volume row can pass it as written. The test reads it as `anyOf`. Fix needs a G3 change request. I confirmed the `oneOf` is in the file.
2. **`interactionType` conflict.** F-003's isolation test forbids that word in the runtime pack; the approved F-048 contract requires it. The build followed the contract and narrowed the test. Decide which rule wins.
3. **Wrong agreed answer in SYS-009.** `data/synthetic/seeds/sys-009.json` still holds F-003's agreed answer "38 ACT Government meetings and the 11 named attendees…" (**Observed**: present). It is not true of this pack, and the approved tasks (T034) say the question set stays unchanged. It will mislead any later test that scores the assistant against it. Suggest a change request before F-004 or F-036 use it.
4. **OPEN-01:** the DEC-11 terms are not yet in `governance/harness/glossary.yaml` (**Observed**: no entry). Human-owned file.
5. **Not run:** `gitleaks` (not installed); the CPU count; quickstart steps 2 to 4 as typed (T086); UAT-01 to UAT-15.
6. **Must still be run by a person in sandbox:** nothing. No access-rule, AI, report-security or Microsoft-platform claim is made by this feature (the access plants are metadata and early warning only; the persona filter that applies `permittedViewers` is F-036).

## 6. Changes since last approval

G3 documents changed after approval: `plan.md` (DEC-18 row), `contracts/generator-cli.md` (default age wording), `quickstart.md` (two lines), plus `docs/architecture/architecture.md` §F-048. Re-approve with the G5 or G6 decision.

## 7. Agent self-check

- Appended only a Phase 8 section to `tasks.md`; no existing task, `spec.md` or `plan.md` touched; no application code touched.
- Checks run in this session (**Observed**): `npm run build` pass; `npm test` 77 files, 295 tests pass; `npm run lint` pass; `npm run type-check` pass; security tests 5 files, 15 tests pass; `check_residency.py` pass (0 region problems, 12 unrecorded locations in the catalogue, not changed here); `check_graph_scopes.py` pass; `npm run reconcile` exit 0.
- Not run: `gitleaks`, quickstart steps 2 to 4, `npx vitest run tests/security` as typed (I ran the same files through `npm test -- tests/security`).
- `git status` shows no human-owned file changed except the untracked `governance/approvals/048-…` and `governance/packs/048-…` folders, which were there before.
- Injection suspects: none.

## 8. Alignment (short)

- **Built:** the Local pack, screening, reconciliation and supplied-list guards. It matches the intent: synthetic only, Australia only, no clearance claimed by the build, role held on the link (D2 — links carry the role, people do not).
- **Next:** F-004 reads the routed 2.0.0 seeds, so F-004 seed tasks wait for this merge.
- **Drift:** one item. The SYS-009 answer key (section 5, item 3) is wrong for the new pack and is a quiet risk for the AI-behaviour tests, where the founding principle is "AI content labelled with sources" and a wrong answer key would score correct answers as wrong.
- **Differentiator idea:** publish the `npm run reconcile` output as a one-page "data health" card in the integration console. A client sees at a glance that the demo world matches the specification, and the same table later checks the Pilot pack.

## 9. Recommendation (the agent's, not a decision)

Approve with conditions. Conditions: run T085 to T087 through `/speckit-implement`; fix or accept items 1 to 3 in section 5; add the OPEN-01 glossary terms; do the NV-02 invented-names review; run UAT-01 to UAT-15 before the business owner signs.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/tasks.md` | G4 plus Phase 8 | `226b8317dca7` |
| `specs/048-local-data-pack-at/implementation-notes.md` | author notes | `4f9cbc1560e8` |
| `specs/048-local-data-pack-at/uat.md` | D09 draft | `dd66b734c401` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not recomputed |
