# Constitution Amendment Notes: F-020 Replanning (AI capture, inbound)

**Ready for review.** **Decision: no change. The constitution stays at 1.6.0.**
`.specify/memory/constitution.md` and `constitution.draft.md` are unchanged and byte-identical
(both SHA-256 `b181f3125d7d…`, **Observed**). The draft is left exactly as it was, as
`prompts/replan.md` asks when nothing qualifies.

**For a person to look at first:** follow-up 1 below. Two controls that waiver WVR-F020-01 depends
on are not in place, and the feature's records do not say so.

## Test applied

`prompts/replan.md` allows an amendment only for (a) a recurring failure the principles did not
prevent, (b) a decision every later feature must follow, or (c) a principle that proved wrong or
unworkable. The default is no change, and a MUST is never loosened.

## Evidence reviewed (Observed by reading the files)

- In full: `implementation-notes.md`, `analysis.md`, `reviews/pr-review.md`, the G6 pack,
  WVR-F020-01. In part: `tasks.md` (with Phase 14: Convergence, T088 to T091), `change-requests.md`.
- The G3, G4 and G5 records, with the earlier G3 and G4 in git; DLG-001 in part.
- `spec.md` and `plan.md` were not read in full (one line of the plan's Constitution Check).

Run in this stage: `check_gate.py` (G0, baseline, F-020 G4 and G5: passed; G3 of F-018 and F-019:
failed, follow-up 4) and `check_traceability.py` (failed, follow-up 6). No test was run; test results
below come from the files (**Inferred**).

## Lessons looked at

| Lesson | Where | Why not a constitution change |
|---|---|---|
| The log writer needs one update, and P6 says "create-only" | ADR-F020-05, WVR-F020-01 | One table, covered by a waiver that expires 31 March 2027. Changing P6 would loosen a rule for one feature |
| A security control was built in the mock only, and recorded as passed | Follow-up 1 | One feature. P10 (served when started) and Article 2 rule 5 already ask for a truthful record. If a later feature repeats it, reconsider |
| A pack raise missed one review id | T088 | Recurring at pack raises (F-026, F-037 and F-040 notes). Pack tooling and WVR-SEED-01, not a principle |
| Pack version, rule id (RS-24), section number and seed fingerprints clashed at the base merges | "Base merge 11 Dec" | Recurring, from features built side by side. Covered by P3 and WVR-SEED-01, as F-037's and F-040's notes say |
| New pack items broke other features' tests that fix the whole pack (F-018, F-024, F-026, F-040) | DEC-F020-MERGE-01 and -02 | Recurring. A test-design fault in those tests, with follow-up 5 |
| Import cycle in the pack code | T090 | The dependency rule **worked**: the test found it |
| Full run red, with load timeouts mixed in | T089, T091 | Recurring; a test-settings matter already with its owner |
| Twelve trap cases in the key, not 15 | PR review, blocking 5 | Decided: the baseline counts emails and documents, so 12 and 3 make 15 |
| Several tests passed the first time they ran | T042, T055, T059, T060, T064 | P10 **worked**: each is reported, with a reason. The code gate did not rule on them (follow-up 3) |
| Contrast failures and layout differences found from pictures | T066, T067 | P21 **worked**: contrast fixed, differences recorded (follow-up 3) |

## Decisions every later feature must follow

None needs constitution text. "Ask the assistant once, and never make the review wait" (ADR-F020-02)
and the two-step confirm (ADR-F020-04) are F-020's design. A later feature that uses the AI
Suggestion log reads ADR-F020-01 and -05 and rule RS-28 (P3).

## Outcome

- No version bump, no amendment log row, and no change to `constitution.draft.md`. `G1-pack.md` is
  left as it is, as in the earlier no-change replannings; it still describes F-041's amendment.
- Follow-ups for a person, not this file:
  1. **Product owner, as security lead: two WVR-F020-01 controls are not in place.**
     - The waiver says every refused write by the log writer raises an F-008 security event. Only the
       records mock keeps such a list; no code in `services/` or the connector raises the event
       (**Observed** by search). The notes left it to "a later task", but no task carries it, and
       T079 records T-LOG-11 as passed on the mock's list.
     - The waiver says the writer is listed under SYS-006 in the integration catalogue before G4.
       It is not listed (**Observed**).
     - Nothing is exposed today: the connector refuses the writer outside simulated mode
       (**Observed**). Keep that until both are done. The hand-off's sandbox checks
       (T-SBX-03) name neither, so a person could pass them and miss both.
  2. **Tech lead: the real store needs the rule the mock has.** After a confirm, the hub empties
     `aiProposal` on a confirmed item, which F-018's RS-21 refuses. The mock has a narrow exception.
     The hand-off sets a change request by G5; none is on file (**Observed**). Without it, the
     second step of a confirm cannot finish on the real store.
  3. **Code gate: items G5 does not mention** (**Observed**).
     - The three P10 "passed first time" groups and the F-020 screen differences (value buttons that
       wrap, names listed twice in AIC-13, and no side-by-side with design-system section 12.3).
     - The review on file is pass 1, "Not ready, 5 blocking", from before both base merges. G5
       explains how each point was closed; no second independent pass is on file. Decide with
       F-037's follow-up 3 and F-040's follow-up 4.
     - The earlier G3 and G4 notes were replaced at the code gate, as in F-037 and F-040. Git
       `80e8e39847` holds them. Still in force from G3: sentiment Suggest stays refused outside
       simulated mode until DEC-F020-16 closes; DEC-F020-17, DEC-F020-18 and PA-01 to PA-05 are
       open. PA-01 was due before G5.
  4. **Architect: G3 is stale for F-018 and F-019** (**Observed**). F-020's change requests touch
     both, but it is not the only cause.
  5. **PROPOSAL, pack owner:** tests that fix every earlier pack item or a whole seed should check
     their own feature's items. Each new pack feature now needs a written exception.
  6. **Housekeeping.** Plan documents still say RS-24 and section 20 (now RS-28 and 26), as G5
     says. Traceability fails for FS-ADM-03, FS-KCS-02, FS-MIG-05 and FS-R2-12, which are carried,
     not built. The contrast of the shared `.select-list-item` is F-052's.
- Still open from earlier rounds: F-040's follow-ups 1 to 6 (git `ca60989339`), F-037's 1 to 7
  (git `d7ca45821e`), F-027's 1 to 7 (git `57643318d2`; the first needs the security lead), F-024's
  1 to 5 (git `f184cbd117`), and Part C rule 6 saying the roadmap "is not present in this checkout"
  (a patch-level fix).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.6.0 (current) | `b181f3125d7d` |
| `governance/packs/constitution/constitution.draft.md` | 1.6.0 (unchanged) | `b181f3125d7d` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/020-ai-capture-inbound/tasks.md` | As merged (`e2a3f2a056`) | `6f74a363eb78` |
| `specs/020-ai-capture-inbound/analysis.md` | As merged | `a9880597b3e9` |
| `specs/020-ai-capture-inbound/implementation-notes.md` | As merged | `82ed3a0ef7a3` |
| `specs/020-ai-capture-inbound/reviews/pr-review.md` | Pass 1, as merged | `12ea21f294a9` |
| `specs/020-ai-capture-inbound/architecture/change-requests.md`, `sandbox-handoff.md` | As merged | not hashed |
| `governance/approvals/020-ai-capture-inbound/G3.yaml` | 2026-12-11; earlier at `80e8e39847` | `f2d501aed4f5` |
| `governance/approvals/020-ai-capture-inbound/G4.yaml` | 2026-12-11; earlier at `80e8e39847` | `815b0a67d3df` |
| `governance/approvals/020-ai-capture-inbound/G5.yaml` | 2026-12-11 | `bb6b57ae7229` |
| `governance/packs/020-ai-capture-inbound/G6-pack.md` | As merged | `5732527e1094` |
| `governance/decisions/WVR-F020-01-ai-suggestion-log-writer.md` | Amended 2026-12-11 | `d27d1601e62b` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | Approved 2026-12-05 | `c311e07c563a` |
| `governance/semantics/integration-catalogue.yaml` (SYS-006) | As merged | not hashed |
| `services/bff/src/capture/ai/`, `connectors/record-store/`, `mocks/record-store/` | As merged | see git `e2a3f2a056` |
