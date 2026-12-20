# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed the round-1 revision (G3 feedback #1) against `review/plan-feedback-1.md`, the pass-1 review, E02 and E03, and the current code. Read: the diffs of `plan.md`, `research.md`, `threat-model.md`, the contract, and the `data-model.md`, `ADR-F029-02`, `test-strategy.md` passages the rulings touch. I did not re-read the files whose pass-1 text is unchanged.

## First item: gate state and what changed in the spec
- **Spec:** `spec.md` is not modified in the working tree (**Observed**: `git diff HEAD --stat` lists no change to it). Nothing changed in the spec this round.
- **G1 is STALE (Observed).** `check_gate.py --gate G2` fails with "G1: STALE — `.specify/memory/constitution.md` changed after approval". The cause is the merge of `chore/sdd-factory-setup` (constitution 2.0.0). It is a human-owned file and the run did not edit it. The plan already states constitution 2.0.0 (`plan.md` Observed line). A person re-approves G1 (and so G2) before G3 can be recorded. `--baseline` passes.
- I could not run Python, Node or a YAML parser in this session (permission refused), so I could not parse the contract or run Spectral either. See item 1.

## Earlier findings (pass 1)
| # | Finding | State |
|---|---|---|
| 1 | Health routes exempt | **Fixed.** Stated in `data-model.md` IFC-04, the contract's security text, threat S-03, `plan.md` FR-023 row. T-AUTH-08 checks no data in either health body, no AI or record log entry, and no change for F-039's tests. **Observed:** `server.ts:1211-1212` answers the health routes in `route()` after `/api` and elevation, with no token step |
| 2 | Hub-client default | **Fixed.** `hubClientIds` required in a 1.5.0 profile, no default, a profile without it does not load; ADR-F029-02, `data-model.md` §7, `plan.md`; DEC-F029-11 carries the Teams-tab Confirm. The loader also refuses a list lacking `webClientId`, which is stricter than asked and consistent with fail-closed |
| 3 | 404 undeclared | **Fixed, with a departure** (item 2 below). `NotOffered` is declared, used on both operations, and `Problem.status` and `type` allow 404 and `not_found`. The trimmed-length note is added to the contract and carried by IFC-08 and T-BAD-01 |
| 4 | Contract not parsed or linted | **Not fixed. Not run, said plainly** (`research.md` "Contract checks"). I could not run it either. By eye, the diff is well formed: `NotOffered` is defined once under `components.responses`, both `404` entries point to it, and it reuses `Problem`. GTE-ARCH-03 is correctly left unpassed. See item 1 |
| 5 | Name read size | **Fixed.** NCK-06/07: ASSUMPTION of 5,000 people, 50 pages of 100, 5,000 ms limit, stopped read gives 503 for the question and `restricted` (so `ask_in_hub`) for a reply, never a partial match; T-NAME-05. NCK-07 says what the read writes (one F-006 read entry per page, **Inferred**; T-NAME-04 pins it) |
| 6 | Threat model | **Fixed in part.** One status per case (401 no `oid`; 403 no hub user or role) in S-02. S-05, D-03 and T-FLT-03 added for the rate limit before the token. "Read once per request, as the user" and "service identities: none new" are in the Elements table. The shared key was **not** adopted (item 3) |
| 7 | Other reviews open | **As ruled** (ruling 8): E04, E09, E12, E14 stay open in DEC-F029-10 for the coordinator |
| 8 | Small | **Fixed.** "Two operations of its own … four entries" and `residency`, `graph-scopes` in checks run. The residency check is recorded as observed (0 region problems) |

## Blocking
None. Nothing in the revision builds the wrong thing, weakens a control or leaves a decision unmade that a person must make. The two departures from the rulings (items 2 and 3) are declared in the plan, so the approver sees them and rules.

## Worth fixing
1. **Contract checks are still not run (`research.md` "Contract checks"; ruling 4).** The ruling asked for a parse, a `$ref` check and Spectral, with the result recorded. The builder and I were both refused the commands, and Spectral is not installed. The record is honest. Fix: a person runs the YAML parse, the `$ref` check and `npx @stoplight/spectral-cli lint` with `.spectral.yaml` before approving, or approves knowing T-CTRD-02 is the first implement task (DEC-F029-08). Rules API-06 (error body and `application/problem+json`) is the one the 404 change was made for. **Observed:** `.spectral.yaml` has `srih-errors-have-a-body` and `srih-errors-use-problem-details` on every `>=400` response, so the builder's reading of the rule is right.
2. **Departure: the 404 carries a `not_found` problem body, not "no body" (ruling 4; `plan.md` row 4; `data-model.md` IFC-07; `changes-to-other-features.md`).** The ruling's wording was "declare the 404 with no body". The builder gave it a body because a bodyless error response fails API-06, and the ruling's own alternative ("or give it its own reply") allows a distinct reply. This is sound and consistent with F-026 (`server.ts:628-635` **Observed**). The approver confirms by approving. No stale text remains: a search for "no body" and "bodyless" in the feature folder finds only the departure notes.
3. **Departure: no single shared key for unverified callers (ruling 6; `threat-model.md` "Reviewer note", S-05).** The owner asked for "one shared key for unverified callers". The builder kept the existing per-remote-address key and explained that a single shared key would change F-004/F-006's limiter for every route, including the hub's own sign-in, and so needs its own change request. **Observed:** the limiter runs before the token (`server.ts:609-611`, `:1166`) and keys on the remote address, and no claim, header or body is read for it. That answers the threat (a caller varying a claim cannot get a fresh allowance). It does not answer a caller who varies the source address. This is a decision for the approver, not the builder: either accept per-address (and record the owner's ruling as changed) or order a new CR and T-FLT-03 variant. It is not blocking because the stated threat is covered and the choice is named.
4. **D-03 says the pre-token steps "do no store read" but IFC-07 writes a refusal entry before the token (`threat-model.md` D-03; `data-model.md` IFC-07; T-FLT-03).** An unauthenticated caller who requests an unoffered path under the prefix causes one access-log write per request. The per-address limit bounds it, but D-03 and T-FLT-03 only speak of reads and say "no store or assistant call before IFC-03" while also requiring an entry per refused call. Fix: say in D-03 that the only pre-token store call is the one nameless refusal entry, bounded by the limit, and word T-FLT-03's fail case the same way, so the task writer does not read two opposite rules.
5. **Worst-case time exceeds the 30 s target (`data-model.md` NCK-06; `plan.md` Performance).** Worst case is 5,000 ms plus 28,000 ms = 33,000 ms for one question, over the proposed NFR-PERF-05 30 s. The plan says the 90% target is judged in P-01 and that the read counts toward it, which is fair for a percentile. Say plainly that a question can exceed 30 s only when the name read is near its limit, and that the reply is then still correct (fail closed). Low value.
6. **Elevation authenticator coverage (`research.md` R-05; CR-F029-03).** The plan now finds that F-039's caller step is in `handleApi` only and extends IFC-04 to the elevation authenticator. Good. Make sure T-AUTH-04's route list names an elevation route explicitly (it is in the plan text; confirm in the test table at tasks stage).

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| DEC-F029-01 | Pack **2.35.0**, re-taken on base 2.34.0 (**Observed** `data/synthetic/config/pack.json`: 2.34.0); T-PACK-06 still reads the base at the first generator task | Matches FR-021 |
| Profile 1.5.0 | **Observed** newest schema enum is 1.4.0, so 1.5.0 is free; `hubClientIds` required with no default; approved list optional, absent means empty | Ruling 3; departs from FR-023's "identity mock" wording by an approved G2 ruling |
| DEC-F029-13 | Name read stops at 50 pages or 5,000 ms; ASSUMED 5,000 people | Labelled ASSUMPTION; fail closed |
| 404 body | Fixed `not_found` problem | Item 2 |
| Rate-limit key | Remote address, as today | Item 3, the approver rules |
| DEC-F029-02 to -07, -12 | As in pass 1, unchanged | |

## Checked and found sound
- **Base re-check (ruling 1) is real, not claimed.** Merge commit `92312f62` is in the branch. I spot-checked the code references in `research.md`'s table against the current tree: the rate limit at `server.ts:608-611`, the unmatched-route 404 and F-026's `isUnderAccountabilityBase` at `:628-635`, F-039's caller step at `:655-657`, the health routes at `:1211-1212`, `refuse`/`sendProblem` at `:595-598`. All hold. Pack version 2.34.0 holds. The table also records what did not change (F-019 contracts, ports, `askAssistant`), which answers the ruling's "as they are now".
- **F-039 reuse (R-20).** IFC-04 extends F-039's `callerApplicationOf` instead of adding a second client rule, so a Power App client cannot be classed as an assistant. `power-app` on the interface is refused, which is the safer side.
- **Residency and scopes.** Residency check is recorded as observed with its limits; SYS-018's unrecorded location still blocks sandbox and live. No new Graph scope.
- **Consistency after edits.** The message enum, outcome names and `ask_in_hub` body in the contract still agree with `data-model.md`; the four-entry `OperationList` wording is consistent across the plan, the contract and the ADR.
- **Test values.** The plan uses the fake GUID pattern `00000000-0000-4000-8000-0000000000c1` and a client name `assistant-client-mock-a`, with no real data. Not next to words such as key or secret in the places I read.
- **Human-owned files.** The working tree shows no change to `AGENTS.md`, `governance/**` (other than the feature's own `governance/packs/029-…/G3-pack.md`, which the plan stage writes), `prompts/**` or `.github/**`. The constitution change comes from the merged base, not from this run.
