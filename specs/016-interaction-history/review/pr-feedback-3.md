# pr gate feedback #3

Code gate decision for F-016: rebase onto F-051 and take pack **2.12.0** (coordinator agent under DLG-001, 8 Dec 2026, 07:30). Not approved yet; this round makes it mergeable. **Speed matters: work in the order below and do not re-run full suites.**

**Merge in progress (started by the coordinator):** `git merge --no-ff --no-commit sdd/F-051` in this worktree. F-051's code is final and takes pack 2.11.0; it merges into the base shortly. Your branch already has F-050 and F-028.
- **Generated data files** under `data/synthetic/answer-key/`, `generated/`, `inputs/` and `seeds/` take F-051's version as placeholders and are staged. You regenerate them in step 2.
- **34 files hold conflict markers.** Resolve each one and stage it (`git add <file>`). Do not commit; the coordinator commits the merge.
  - **Screens** (`App.tsx`, `ProvingPage.tsx`, `OrganisationRecordPage.tsx`, `PersonRecordPage.tsx`, `register-form-parts.tsx`, `register-registrations.tsx`, `SecondaryButton.tsx`, `RecordHeader.tsx`, `date-time.ts`): keep F-051's themed markup, shared parts and tokens and F-028's Ask wiring, and add F-016's routes, timeline section and links. F-016's screens follow design-system §12.1 through F-051's shared parts. No colour or size literal.
  - **Everything else** (`generate-pack.ts`, `config/pack.json`, `package.json`, the mocks, BFF, local-system scripts, helpers and tests): a union of both sides. `package-lock.json` stays as on F-051. In `architecture.md` keep every section and give F-016 the next free number.
  - **Version literals** (the F-006 and F-009 answer-key schemas, `all-seeds-pack-version` and any other test that pins the version): **2.12.0**.

**Order of work:**
1. Resolve and stage the 34 files.
2. Set the pack to **2.12.0** everywhere the version lives (`pack.json`, the packVersion consts in the F-006 and F-009 contracts, `tests/helpers/pack-version.ts`, `directory-changes.json` `reviewRecordId` `GEN-009-R8`, `generationId` GEN-018). Run `npm run generate`, `validate` and `reconcile`. `seeds/sys-001.json` and `sys-001-changes.json` must differ from F-051's **only** in `packVersion` and `generationId` or `reviewRecordId`. Record both SHA-256 values in `implementation-notes.md` **as soon as they exist**: the coordinator drafts GEN-018 and GEN-009-R8 from them while you test. If anything else differs, stop with a G01 note.
3. Do the items in the two sections below.
4. **Tests (waiver WVR-E2E-01, product owner, 8 Dec):** build, lint (token-use 0 findings), type check, residency, graph scopes and `npm run tokens:contrast` in full. `npx vitest run --changed sdd/F-051`, F-016's own browser specs, and the smoke set (`sign-in`, `shell-frame`, `shell-navigation`, `route-guard`, `register-list-and-pages`, `framework-form`, `style-guide-access`). Then the full `npm test` **once**. Under DEC-TEST-LOAD-01, a file that fails under load and passes when re-run alone counts as passed; list it in the pack. Do not re-run a full suite to get a cleaner result. Tests that start the system fail on "no review record yet" until the owner records GEN-018 and GEN-009-R8; name them as expected.
5. Write no `governance/approvals` file. Bundle budget holds for the combined first load; keep new pages on demand. Then stop at the pr gate.

## Added 8 Dec 2026, 04:50 (pr review pass 3, 0 blocking): also do in the rebase round
- Name FR-021 (confirm), the date part of FR-019 and FR-029 in G5 pack section 4 gap 1: outside simulated mode they are refused until OI-F016-21 (CR-F016-09) is decided by the architect and security lead.
- `reapply-typed-values.tsx` and `interaction-messages.ts`: neutral words after an unknown outcome (do not say someone else changed it).
- `Timeline.tsx` `useFocusKeptAfterMore`: when loading more fails again, focus the new "Try again" button, with a test.
- Test time limits raised from 5 s to 30 s (`records-offline.test.ts`, fault-mode cases of `record-store-interactions.test.ts`): left for the owner to agree at G5; list it in the pack's decisions table.


## Owner decision, 8 Dec 2026, about 06:05: CR-F016-09 accepted with conditions
The product owner (also security lead under WVR-001) chose "Accept with conditions" for CR-F016-09 and ADR-F016-09 (OI-F016-21). The decision-log row DEC-F016-CR09 is drafted for the owner to add to `governance/decisions/DECISIONS.md`. In the rebase round:
- Set CR-F016-09 and ADR-F016-09 to **Accepted, with conditions**, citing DEC-F016-CR09, 8 Dec 2026. List the five conditions: (1) yes or no only, never names, counts or ids; (2) every call written to the access log; (3) the security lead reviews the Dataverse rule before it is built; (4) a person tests it in sandbox before any live use; (5) simulated mode stays as built.
- Keep the code as it is: sandbox and live still answer "unavailable" and refuse confirm and date change until conditions 3 and 4 are met. Do not remove the `runSimulatedOnly` gate.
- Add a test that every `hasHiddenLinks` call (simulated mode) writes one access-log entry (condition 2), if it does not already.
- G5 pack section 4 gap 1: say the change is accepted with conditions, and that FR-021, the date part of FR-019 and FR-029's parity stay refused outside simulated mode until conditions 3 and 4 are met.
- Close OI-F016-21 as "decided; conditions 3 and 4 open, owner and security lead".
