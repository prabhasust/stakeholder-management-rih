# Independent review: pr gate

Pass: 1

Blocking findings: 0

Scope: the uncommitted F-012 work on `sdd/F-012` (services/background, connectors/power-automate, mocks/flows, contracts, data/synthetic changes, tests), reviewed against `spec.md`, `tasks.md`, `plan.md`, `implementation-notes.md` and E06. Gates G2 to G4 have approval records; G4 itself is not stale.

## Blocking
None.

## Worth fixing
1. **Stale approvals, listed first as the process requires.** `check_gate.py --feature 012 --gate G4` (Observed) reports G3 STALE for `plan.md` and `data-model.md`. `implementation-notes.md` ("Stale approval carried at start") says both were changed in tasks feedback 1, and their hashes match the "Sources used" in `tasks.md`; this run changed neither. No task told the implementer to edit them, so they are not the "tasks told the implementer to update" case. The earlier stop note `governance/stops/2026-12-01-012-converge-g3-stale.md` records the same. Person action: re-approve G3 for those two files at this gate. G4 is not stale, so `tasks.md` changed by ticks only.
2. **`js-yaml` is used but not declared.** `tests/support/contract-shape.ts:8-9` loads it through `createRequire` because ESLint brings it in. A change in ESLint's tree would break the contract tests silently on a fresh install. Fix: a person decides to declare it as a devDependency (ADR and G3 change request, as the notes say), or the tests parse the YAML another way. The notes disclose this.
3. **Spectral not run (T001).** The four contract files only have a parse test. Fix: a person or the pipeline runs `.spectral.yaml` over `contracts/background/`, `contracts/power-automate/` and the approved contract files before merge.
4. **No secret scanner run.** `implementation-notes.md` T093/T098: only `tests/security/foundation-scan.test.ts` ran; gitleaks was not run. A manual search of the diff found no secret, but this is Inferred. Fix: pipeline gitleaks on the PR.
5. **No rule keeps product code from importing `tests/stand-ins/`.** `.dependency-cruiser.cjs` is human-owned and the run rightly did not edit it. Until a person adds `product-code-never-imports-stand-ins`, only `tests/security/mock-boundary.test.ts` and `background-start-up-profile.test.ts` guard T-13/T-21. `scripts/start-background-simulated.ts` is the one non-test importer of stand-ins; it forces `ENVIRONMENT_PROFILE: "simulation"` and is outside the service package, which is sound.
6. **Some tests did not fail first.** Notes record eight US2 tests, four US3 tests, T057 and T085 passing on earlier code. They are disclosed, and the cases that drive the new code did fail first, so this is not blocking. A reviewer should read those tests as regression checks.
7. **Restart and recovery evidence is Inferred.** `background-restart.test.ts` reuses in-memory stores, so NFR-AVL-12 and SC-002's restart part are not proved. Held-aside content is kept with no time limit (D-Q5) in memory only. The notes state that no business job may use hold-aside until DEC-F012-02 closes at F-011 G3. The approver should carry that condition forward.
8. **Nothing is committed.** `git log main..HEAD` holds no F-012 commits, so "one task per commit" with `T### [FR-###]` messages (AGENTS.md) cannot be checked. The G5 pack says the workflow commits after the code gate. Person action: confirm that is intended, or ask for the history to be split by task.
9. **Real-interface fidelity is open.** The copied Power Automate interface (plan OI-02) and the real request and time limits (DEC-F012-01) are unconfirmed. This is disclosed in notes T090/T095 and settled by sandbox runs, so it is not a defect in this PR.

## Checked and found sound
- **Checks, Observed in this review:** `npm test` gave 92 files, 256 tests passed; `npm run lint` and `npm run type-check` printed no error. Build, residency, graph-scope and traceability results were not re-run by me, so they are not Observed here; the notes' T098 table reports them.
- **Output counts:** `data/synthetic/seeds/sys-007.json` holds 6 `FLOW-RUN-*` items, all `dataClass: general`, with 1 access plant. `data/synthetic/faults.yaml` holds exactly two fixtures (`FAULT-SYS-007-DUPLICATE`, `FAULT-SYS-007-MALFORMED`). The spec asks for one or more successful runs, one retried run and one failed run (content type 26, FR-017); the notes show 4 succeeded, 1 retried and 1 failed. Both are consistent with SC-007. The other seeds changed by one line each (pack version); I did not diff all 23 line by line.
- **Protected files:** `git diff HEAD` over `.dependency-cruiser.cjs`, `governance/`, `AGENTS.md`, `.github/` and `.claude/` is empty. The only changed non-F-012 files are additive `mocks/shared/persona.ts`, the type move in `mocks/shared/status.ts`/`run-manager.ts` (breaks a circular import, no behaviour change), `data/synthetic/*` generator files, `package.json` (one script, no dependency), `scripts/start-local.ts` and `docs/architecture/architecture.md` (T091).
- **Unsafe start refused:** `services/background/src/main.ts` takes the verifier as a required argument and refuses a mock-token verifier or the `simulation` rule in a client environment, or with no environment profile, before anything listens (T-21).
- **Trigger policy:** the caller kind comes only from the verified token. Refusals are audited. A down audit log refuses the action (`trigger-policy.ts`).
- **Job runner:** one run per job at a time, with the slot reserved before any await. Items are idempotent by `itemRef`. Waiting (open circuit) and held aside are distinct states, and a throwing job cannot leave a run `running`. The run history stores counts and categories only, and the error message is dropped (BE-20).
- **CON-09 client:** shared framework with time limit, back-off, `Retry-After` and a circuit breaker. Fields are filtered by data class and none leave, since the contract declares none. A hostile `nextLink` is refused by origin check. The lookup before a repeated start happens only after a time-out or a lost connection. Names are validated against a pattern. Credential comes from a source object, never a literal.
- **Residency and scopes:** no region, service or Graph scope was added (notes T087). Registration refuses a target recorded outside Australia.
- **Traceability and notes:** `implementation-notes.md` has a "How to read this change" section (T096), lists the plan document updated and the changes needed in human-owned files, and discloses the tests that did not fail first.
- **Test strength:** the samples I read (`background-duplicate.test.ts`) assert counts of flow runs per item and the 409 body and history entry, and would fail if the behaviour were missing. `job-control-responses.test.ts` validates replies against the contract and refuses undeclared properties.

## Assumed defaults for the approver
None found in this stage's files; the open items are DEC-F012-01 (real limits) and DEC-F012-02 (durable stores, F-011).
