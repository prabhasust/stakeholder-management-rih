# Independent review: pr gate

Pass: 1

Blocking findings: 2

Gate state (Observed, `check_gate.py --gate G4`): G3 STALE only for `quickstart.md`, which T039 told the implementer to update. Expected; a person re-approves it here. I relied on the G2 and G4 records. G4 `tasks.md` was changed by more than ticking boxes (BLOCKED markers on T018 to T020): list for re-approval.

## Blocking
- `implementation-notes.md` (DEVIATION T027), `services/bff/src/briefings/meetings-door.ts`: the plan says a calendar event body is never requested, but F-017's connector always selects the body, so meeting packs pull invitee-visible body text into the BFF. The code discards it and a security test checks it is in no reply, but the plan's control is not met and the notes leave the choice to a person. Fix: the approver decides explicitly in the G5 pack whether to accept this, or whether F-017's `EVENT_SELECT` drops the body (a change to another feature that needs a CR). The G5 pack does not mention it.
- Closing checks T036, T037, T039 and T040 are unticked and the evidence is incomplete: bundle-size guard fails (181,719 bytes against 180,000); `npm run probe` is `incomplete` (`recordDoors` and `assistantDoor` not tested; the started-system test is offered instead); full `npm test`, `npm run test:e2e`, the smoke set, Spectral and gitleaks did not run. The G5 pack's "Nothing was committed" line is out of date. Fix: the approver must either accept these in writing (budget raise or waiver) or send the feature back; the pack should state each as an open decision rather than a pass.

## Worth fixing
- Scope: 15 regenerated `*-types.ts` files outside F-030 (for example `apps/web/src/features/risks/risk-types.ts`) add `privacy_sign_off_required` to the Problem type list. This is correct base drift, not an F-030 task (E06 check 1). Restore them or split into their own commit.
- Test order (RD / P10): the pages (T032, T033) and the browser specs were written before their tests, so the 27 component tests were never seen failing. The notes disclose it; a person weighs it.
- T034 times only record subjects, not the meeting, review or export routes. NFR-PERF-06 is [Proposed], so not a gap in a requirement.
- AI lines (T018 to T020) are absent by decision DEC-F030-03. Coverage of S-30-07 to -09 and A-30-01, -02, -05 is blocked; the interim notice `ai-unavailable` is shown. Not a finding against the code.
- `architecture.md` §31 sequences for CON-11 retry, sign-in and 429 were not rewritten (E12-6); the `quickstart.md` was not walked by hand.
- Five tasks with the same test in the base fail by timeout under load (listed in the notes). Not caused by this feature.
- F-006's shared Problem contract does not list the six new problem kinds; decide at G5.

## Checked and found sound
- Observed: `npm run type-check` and `npm run lint` pass.
- Observed: 21 F-030 test files, 181 tests, all pass, including `briefing-served` (earlier red on purpose), the seal, the fence, export security and the contract tests. The export security test checks that the canary, opinion marker and hidden free text are in no Word or PDF file.
- `seal.ts`: HMAC-SHA-256 with a per-process key held in memory, `timingSafeEqual`, canonical base64url check, expiry, per-user `oid` binding, no wording in the seal. Failure paths do not echo the seal.
- `export-door.ts` and `sealed-rebuild.ts`: the seal must say reviewed; records are read again as the user; every source is checked against the export right; one export entry is written before the reply; the file name carries no subject name; the file is `no-store`.
- No secret, `fetch` or `process.env` in the briefing web code (notes, grep). Residency and Graph-scope checks pass per the notes (not re-run by me).
- Test assertions I read check behaviour (refusals, counts, absence of wording), not trivia.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| T008 seal cutting | one line at a time from the fullest section |
| T008 signature text | covers `"v1." + base64url(payload)` |
| T013 issue chooser | 50 newest, read over up to five pages |
| T013 meeting subject | 404 until the meeting door exists (now built) |
| T023 export reads | not logged as reads; one export entry |
