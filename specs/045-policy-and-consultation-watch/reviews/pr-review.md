# Independent review: pr gate

Pass: 4

Blocking findings: 1

## Gate state (first item)
- G3 is expected STALE for the plan documents and contract the tasks told the implementer to update, and G4 only if `tasks.md` changed beyond ticks (the notes say it is unchanged). A person re-approves them at this gate. I did not run the gate check for G5.
- Base drift (files that differ only from the base branch) is not a finding.

## Earlier findings
- Pass 3 blocking, `f022-store-budgets` listIssues with a role filter (23 against 20): **fixed.** The file now carries a ceiling of 23 and a header comment (lines 8-11) naming the owner ruling and F-045's records. I read the file; I did not run it.
- Pass 3 "worth fixing": nothing is committed (still true, see below); `test-results/` not restored (still true, see below); other budget failures unrecorded (not re-checked by me); traceability FS-R3-03 (unchanged, a person decides).

## Feedback 3, ruling by ruling (diffs read)
1. Secret scan: `NOT_USED = "test-only"` constant in `mode.test.ts`; notes say `store-port.test.ts` and `policy-watch-probe.test.ts` got the same fix. **Sound.**
2. F-039 seed fixture: named set `SET_ASIDE_FOR_F045` of the six seeds, applied to both sides; every other seed is still compared. **Sound.**
3. F-009 files: cause was `reviewRecordId` GEN-009-R27 in `directory-changes.json`; now R28; regenerate wrote nothing new for F-009. **Sound.**
4. and 5. Role lens and export keys: `generate-pack.ts` builds the policy watch before the keys and feeds them F-045's rows; the keys were regenerated, not hand-edited. The notes say the three LS-06 records are Network scope, General sensitivity, and that the Retail-facing person is left out by the export door. **Sound as reasoned. Inferred**; I did not re-run those suites.
6. Usage-mark user id: `settings-view.ts` replies "not shown" for `policyWatch.itemResponsiblePerson` (both `fsDefault` and `value`), the stricter option. Recorded in the notes. **Sound.** The administrator can no longer see who is responsible; the notes mark this as an assumption.
7. Bundle size: 179,998 against 180,000 (reported Observed). Budget unchanged. **Sound but fragile:** a 2-byte margin.

## Blocking
- `apps/web/src/features/policy-watch/policy-watch-registrations.tsx:29` against `apps/web/src/features/relationships/relationship-registrations.tsx:28` and `apps/web/src/shared/records/record-page-slots.ts:49-50`: F-045 breaks F-025's person page. Both features fill the one `summarySections` slot of the `person` table. `registerRecordPageSlots` merges with `{ ...existing, ...slots }`, so the later registration replaces the earlier one. F-045 registers after F-025. The person page then loses F-025's relationship sections (the "Latest assessment" section) whenever F-045 is registered. The implementer reports `register-list-and-pages.spec.ts:118` (UI-02) failing on this cause; that spec is in the required smoke set. I confirmed the mechanism by reading the code; I did not run the spec. It is a regression in another feature's approved behaviour, and the implementer left the decision open ("needs a G3 change request"). Approving as it stands ships a person page that is missing approved content. Fix: a person decides the smallest design change, via a G3 change request. Either give `RecordPageSlots` a second slot (for example `linkedSections`) that `PersonRecordPage.tsx` draws after `summarySections`, and register F-045's person section there, or make the registry keep a list per slot name. Then UI-02 must pass.

## Worth fixing
- **Nothing is committed.** The working tree holds modified, deleted and untracked files (`LinkedSection.tsx`, `policy-watch-title.ts`, `register-policy-watch.tsx`, `pr-feedback-3.md`). Commit by cause as `T### [FR-###] summary`, and add the new files.
- **`test-results/` is not restored.** Feedback 3 asks for `git checkout HEAD -- test-results` as the last step. `git status` still shows modified and deleted files there and an untracked folder. Nothing under it should be committed.
- **`shell-frame.spec.ts:46` fails** (`/interactions` shows the Interactions page). The notes say it is Inferred to fail on the base too, which was not confirmed. A person should run it alone on the base before this gate. If it fails there, it is not F-045's.
- **Behaviour changes from the bundle work:** the item page title is now "Policy watch" for both pages, and an unknown address under `/policy-watch` shows the policy watch not-found message. Both are small and recorded. A direct address registers one render late, and the a11y and direct-address specs pass per the notes.
- **Traceability script still fails on FS-R3-03** (out of scope, carried by T110). A person decides whether it counts as covered.
- **A person's steps before G5:** Spectral, the secret scan (gitleaks), a `--changed` run on an idle machine (T035, T113, T117, T118). Not run; I did not run them either.
- **Evidence is simulated only.** Access rules, ring-fencing and receipt reads count from sandbox (NFR-INT-11); `sandbox-handoff.md` and `uat.md` cover this.
- **Root `implementation-notes.md`** duplicates the feature notes in a separate section. Keep one place.

## Checked and found sound
- The changes in feedback 3 stay inside F-045's adaptations. No F-039 behaviour changed and no budget or ceiling was raised for the bundle.
- I ran nothing this session. All test, build, lint and type-check results above are the implementer's record (Observed by them), not mine.
- No secrets, regions outside Australia, real data or live connectors seen in the diffs read. The run touched no human-owned file beyond what the tasks name.
- Failures and open items are reported honestly in the notes. The UI-02 failure is disclosed, not hidden.

## Assumed defaults for the approver
| Default | Where | Effect |
|---|---|---|
| An administrator need not see the responsible person's id in settings (shown as "not shown") until a name can be shown | `implementation-notes.md`, ruling 6 | Stricter data handling; no control weakened |
