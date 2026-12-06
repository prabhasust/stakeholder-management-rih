# pr gate feedback #1

Code gate decision 1 for F-014 (coordinator agent under DLG-001, 6 Dec 2026). This answers the pr review pass 2 blocking findings by choosing.

1. **TS-39 list budget (34 store calls against at most 6).** Decided: option (a), batch it. The TS-39 budgets stay as approved (list at most 6, person at most 8, organisation at most 16).
   - Replace the per-card last-contact roll-up with one batched read for all the organisation cards on the page, through the existing F-005 store query (a filter over the page's organisation ids). Use no new contract and no new dependency.
   - Write the failing perf assertion first (it already fails at 34), then make `npm run test:perf:register` pass.
   - If the batch cannot be done without changing F-005's contract, stop with a G01 note naming the exact contract gap. Do not loosen the budget or change what "last contact" means.
2. **FR-029 vs DEC-F014-15 / T013.** Decided by order of authority: FR-029 (the approved spec) is above DEC-F014-15 (the plan), so earlier features' items stay.
   - Record in implementation-notes.md that DEC-F014-15 is amended: the register holds F-014's own 40 external people **plus** the 6 F-005 fixture people and the 2 internal-person rows from earlier features, each named by id.
   - Change `tests/unit/register-pack-items.test.ts` to assert these exact sets: 40 F-014 ids, the 6 named F-005 ids and the 2 named internal rows. Do not assert "plus earlier features' rows" loosely.
   - Do not remove or relabel F-005 rows.
3. **The F-009 byte checks (f009-pack x2, f009-every-change-kind, f009-joiner) and records-offline.** Cause, Observed by the coordinator: the generator now builds F-009's change records and engine scenario files with pack 2.6.0, but the committed files are still the 2.5.0 build. Decided:
   - Regenerate and commit the F-009 change records (`seeds/sys-001-changes.json`), the answer key and the engine scenario files at 2.6.0, under CR-F014-07 (extended to name these files). The coordinator accepts this for the F-009 owner under DLG-001, for re-approval at G5.
   - The generation log gets a new change-records generation, GEN-009-R2, whose review record path is `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R2.yaml`. **Do not write that file:** it is human-owned. The product owner records it.
   - Record its sha256 in implementation-notes.md (Observed). Check that the change content (14 planned changes, the same ids and kinds) is unchanged apart from the version, and say so.
   - Until the product owner records the review, the seed-review check is expected to refuse GEN-009-R2. Name the tests that fail for that reason only. Every other F-009 test must pass.
4. **Lint and type-check.** Run them (`npx eslint`/`npm run lint`, `npm run type-check`) together with the build, the graph-scopes and residency checks (with /usr/bin/python3 first on PATH) and `npm test`, and record the results. If `node_modules/.bin` is missing, use `npx`; do not install new packages.
5. **The converge stop note (G5 not approved)** is expected: G5 is this pr gate. It is cleared by this decision.

Then stop at the pr gate.
