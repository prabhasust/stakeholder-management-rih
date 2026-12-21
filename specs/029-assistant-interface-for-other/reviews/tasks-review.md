# Independent review: tasks gate

Pass: 1

Blocking findings: 4

Relied on: G3 record (`check_gate.py --gate G3 --no-chain` printed GATE CHECK PASSED, WVR-001 note, Observed). G4 not checked (gate under review). Review prompt: E05 plus `prompts/author-self-check.md` "Tasks and analyze". I read `tasks.md` and `analysis.md` in full and confirmed the constitution wording and the spec SC lines. I did not run tests (none exist yet at this stage).

## Blocking
- tasks.md T021, T024 (SC-001, FR-020): No task checks that every one of the 20 CON-18 items, for each of the 4 users, matches the answer key (SC-001, 100%). T-ASK-01 covers only `answered` items whose key class is general or sensitive. The 5 out-of-scope items and the 3 `ask-in-hub-*` items are never compared with `T-C18-IT119`. T009 writes `T-C18-REFUSE` and `T-C18-FLT` expectations that no test task reads. Fix: add an all-20 x 4 sweep against `T-C18-IT119` (in T021 or T024) and make T015/T022 read `T-C18-REFUSE` and T029 read `T-C18-FLT`. Otherwise drop the unused keys from T009. (Confirms analysis H1.)
- tasks.md T021, T022, T024, T027 (constitution P10, `.specify/memory/constitution.md:167`): The constitution requires a test over seeded records to count the answer-key cases it ran and fail at zero. Only T-LEAK-03 says so. The other answer-key-driven tests (T-ASK-01, T-ASK-04, T-AUTH-02, T-CLS-02, T-WRITE-01, T-LEAK-01/02/04) run over filtered sets that would pass on an empty set. This weakens a constitutional control. Fix: add "counts the answer-key cases it ran and fails at zero" to each of those tests. (Confirms analysis H2.)
- tasks.md T027, T029 (test-first rule, P10): T027 and T029 say their tests fail first. After T023 several of them pass without new code: T-WRITE-01, T-OUT-01, T-FLT-01, T-FLT-02 and parts of T-LOG-01/02, since T022 already needs the `askingAssistant` entry and T017/T023 already write refusal entries. The "First failing run" table would then record a false failure, or the implementer would stop on a test that cannot fail. Fix: list each sub-test that passes at its first run as a regression guard with a named mutation, as T024 and T025 do, or move those tests before T023. (Confirms analysis H3.)
- Carried review items, DEC-F029-10 (analysis H4): E04, E07, E09, E12 and E14 are listed as "Open, before G3 approval". The spec's AI flag also asks for E09 before G3. G3 was approved with no conditions and no review record exists. No task owns them, and a builder may not arrange its own review. A person must decide at G4 whether each is waived to G5, run before implement, or held elsewhere. Fix: record that decision in the G4 approval. This is not a change to `tasks.md`.

## Worth fixing
- T015 (analysis M1): add the three G3 carry-ins: the one nameless refusal entry before the token check, bounded by the per-address limit (D-03); a concrete elevation route path for T-AUTH-04; and the fail-closed note on a reply slower than 30 s when the name read is near its 5,000 ms limit (T020/T033).
- T032 (M2): add OI-F029-RATE-KEY, which the G3 approver asked to revisit before sandbox mode.
- T026 (M3): a `not run` probe must be recorded as an FR-008/P10 gap for G5, never as done.
- T029 `slow` (M4): fix one expected outcome from `T-C18-FLT`, not "answered or timeout".
- T027 (M5): add a whole-run before/after store snapshot for SC-004 ("0 records changed across the whole run").
- T029 T-LOG-01 (M6): add a ring-fenced source case. FR-015 covers restricted or ring-fenced.
- T035 (M7): `git diff --stat main -- governance ...` will always list the legitimate approval and pack files. Name the allowed paths.
- Low items L1 to L6 from analysis.md: A-05 should be A-02; BI/BRU id forms; the `appid` fallback is assigned to CR-F029-03 but done in T005; NCK range in the plan; SYN-EXT-05 tag; the Sources table omits the constitution and G3.yaml. L4 is a plan wording fix for the next plan edit and needs no G3 re-approval.

## Checked and found sound
- Every FR-001 to FR-030 and NFR-001 to NFR-004 maps to at least one task and one test. analysis.md reports `check_traceability.py --stage tasks` PASSED; I did not re-run it.
- Tests-before-code order holds in every phase. The regression-guard exception (T024, T-FENCE-02) is stated with mutations.
- No task writes a human-owned file. The T034 and T035 hand-offs go to `implementation-notes.md`. No CI workflow is needed.
- Grant and refusal are both tested for access rules (T015, T022). The five fault types and the request id are covered (T029, T021). Test data comes only from the generator, so it is synthetic. The sandbox hand-off is listed (T031, T032).
- 37 tasks, within DEC-F029-12's limit of 40. `spec.md` and `plan.md` hashes match the Sources table (per analysis.md). Analysis reports 0 critical; this review agrees with its H1 to H4 as above.

## Assumed defaults for the approver
None at this stage.
