# Independent review: pr gate

Pass: 1

Blocking findings: 4

Scope: code on `sdd/F-028` against merge-base `3f9d864` (125 files, about 6,000 lines added), the E06 checks and the implement list in `prompts/author-self-check.md`. I read the new BFF route, the connector and mock changes, and the pane code under `apps/web/src/features/ask/`. I could not run the vitest suites (the sandbox asked for approval), so test results below are **Inferred** from `implementation-notes.md` and the G6 pack unless marked **Observed** (I ran it and saw the result).

First item (expected, not a finding): the gate check reports G3 STALE for `plan.md` and `quickstart.md` (the approved tasks T001, T019 and T035 told the implementer to edit them) and G4 STALE for `tasks.md` (the convergence step appended T037 to T042). A person re-approves these at this gate.

## Blocking
- `specs/028-ask-in-plain-english/tasks.md` lines 226, 230 and 324 to 329: T032 and T036 (the closing task) are not ticked, and the six convergence tasks T037 to T042 are open. The G6 pack (`governance/packs/028-ask-in-plain-english/G6-pack.md`) says "Needs input" and lists five areas as partial or missing. The work is not finished. Fix: do T037 to T042 and T036, then ask for review again.
- Bundle budget (NFR-PERF-05, T037): `tests/performance/bundle-size.test.ts` fails by 184 bytes gzip (175,574 against F-010's approved 173,532), per the notes (**Inferred**). This feature breaks an approved budget in a test that passed before it. Fix: split the Ask provider and client further so the first load holds only the header button, or have F-010's code owner decide on the budget. The agent must not raise it.
- Start-up and traceability checks fail (T038, T039). `tests/system/start-command.test.ts` `fr_001` and `fr_002` failed in the verify log; the busy-port cause is only guessed (**Inferred**), so a real regression from the new seed or prompts is not ruled out. `python3 governance/scripts/check_traceability.py --feature 028 --stage implement` (**Observed**) ends `TRACEABILITY FAILED` with "Requirements without tests: NFR-030, NFR-034". Fix: run `start-command` alone with ports free, and add tests or tags for NFR-030 and NFR-034.
- Pack version and ring-fence evidence are unfinished (T040, T042). `data/synthetic/config/pack.json` is still 2.8.0, but FR-026 and SYN-SEED-04 need 2.9.0. That bump waits on two directory review records only a person can write (see the two `governance/stops/2026-12-07-F-028-*` notes). `npm run probe` still prints `incomplete`, with `recordDoors` and `assistantDoor` `not-tested`, so T032's evidence for NFR-SEC-S03 and NFR-INT-06 is open. Fix: a person records the review records so the bump can be taken; run the probe against a started system. Gitleaks and Spectral are not installed and stay person-run.

## Worth fixing
- Tests-first was broken: the notes say the pane code (T014 to T019) was written before its tests, and none is mutation-checked (T041 is open). The tests I read assert outcomes, but none has been shown to fail. Run T041.
- The `.dependency-cruiser.cjs` rule `no-read-of-assistant-configuration` is only proposed (human-owned file). Until a person adds it, only test T-CONF-05 stops code reading `assistant/`.
- OI-02 (the security lead's confirmation of DEC-F019-05) is open, and `spec.md` still says "Before G4". The person re-approves the spec at this gate.
- Edits to F-010 code need its owner's sign-off: `Header.tsx`, `BottomBar.tsx`, `Shell.tsx` and `tests/e2e/shell-frame.spec.ts`. The widened `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` is not listed in CR-F028-03.
- `implementation-notes.md` has two "How to read this change" headings (lines 5 and 154); the first still says "written in T036". Keep one.
- `features.yml` (new F-051 entry) and `docs/roadmap.md` differ from the merge-base. I could not check them against `SDD_BASE_REF` or the base branch (the variables were not set). They look like base-branch changes; if the run made them they are out of scope.

## Checked and found sound
- Data size: the question set holds 79 questions (5 off-topic, 6 opinion, 1 person-fact, 1 unverified-stakeholder, 1 rendering-plant, 65 earlier). Spec Q4 asks for at least 5 each of off-topic and opinion. Counts are tested (T-DECL-01; 79 of 79 in `test:perf:ask`; **Inferred**).
- `services/bff/src/assistant/suggested-questions-route.ts`: reads the setting as the signed-in user each time; two rows are refused, not resolved by picking one; a bad value gives an empty list with a payload-free diagnostic (key and fixed reason only); no store token or an unreadable store is 503, never an empty list. The route is `GET` only, and the server refuses a query string or body, a caller with no hub role, and over-limit calls first.
- Decline path: `connectors/assistant/reply-reader.ts` gives a decline precedence over any message beside it, so assistant text never reaches the person. `answer-view.ts` logs it as denied/refused without a permission-test failure; T-DECL-07 shows ten declines raise no `repeated_denials` alert (**Inferred**).
- Pane: `pane-reply.ts` shows an answer only for outcome `answered` with text and at least one source whose link stays inside the hub (no `//`, scheme or backslash). The answer text is one string child, so no markup is parsed. `useAskQuestion.ts` keeps exchanges in memory only, drops a reply that arrives after reset, aborts the request, and refuses a second question while one is in flight.
- `npm run lint` and `npm run type-check` printed no error in the output I saw (**Observed**, header lines only). No secret, non-Australian region or live connector setting in the code I read.
