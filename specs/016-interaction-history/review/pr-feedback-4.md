# pr gate feedback #4

Code gate decision for F-016, review pass 4 (coordinator agent under DLG-001, with the product owner's decision on B2), 8 Dec 2026. **Not approved yet.** The rebase onto F-051 is committed (5bdae6d), the two retired files are removed (07846d2), and the base is merged in (3421290: F-051 final, WVR-E2E-01, WVR-PERF-01, DEC-TEST-LOAD-01). The product owner places GEN-018 and GEN-009-R8 at the start of this round; if they are not there when you reach the tests, record that and stop at the gate. Do the following, in this order, then stop at the pr gate.

## Blocking
- **B1, access-log `detail` key.** Do not add a key to F-006. Write the hidden-links entry with the existing `action` key: `action=hidden_links` in place of `check=hidden_links`. Change `tests/unit/interaction-hidden-links-log.test.ts` so it validates the written entry against `packages/canonical-model/schemas/access-log-entry.schema.json` (the `detail` pattern included), and show the test fails on the old `check=` form before the fix.
- **B2, the six-week reference answer (FS-ASK-01; F-019 spec lines 192 and 296).** Product owner's decision: **option B, raise the source limit.** Restore the full agreed answer: every confirmed ACT Government meeting in the 42 days before T with an approved attendee, F-016's case meetings included, and restore the 6 pack meetings (INT-139, 140, 142, 144, 146, 148). Raise Ask's source limit to the smallest value that fits that answer with a margin of 10 sources, and no further; state the count and the new value. Write it as change request CR-F016-10 against F-019 (and F-028 where its tests or settings pin 50): the old and new value, why, the extra sources per question and what that does to cost per question (reasoned, no invented prices), and the files changed. The limit stays a single setting, enforced in the same place; no other AI control changes. Keep every test that proves the limit is enforced, moved to the new value, including the refusal or trimming when a question would exceed it.. Correct the code comment, the implementation notes and G5 pack section 2, and add a test that compares the agreed answer with the meetings counted from `seeds/sys-006.json`.

## Then run the tests that were blocked (WVR-E2E-01)
- The 132 test files that failed on the missing review record, F-016's own browser specs and the smoke set. Under DEC-TEST-LOAD-01, a file that fails under load and passes alone counts as passed; list it. Do not re-run the full `npm test` (it ran once this round); re-run only the blocked and failed files.
- Start the merged system once (`npm run start:local`) and take the timeline pictures the plan lists, at 1280 px, light theme (P21 is proposed; follow it).
- Secret scan: `gitleaks git . --config .gitleaks.toml --log-opts="chore/sdd-factory-setup..HEAD" --redact`. Record the result.

## Accepted, no change
- The header card counts as "key details" for FR-005.
- The unbuilt design-system section 12.1 items are listed in the G5 pack as gaps for a later feature; they do not block this gate.
- Test time limits raised from 5 s to 30 s (`records-offline.test.ts`, the fault cases of `record-store-interactions.test.ts`): accepted under DEC-TEST-LOAD-01.
