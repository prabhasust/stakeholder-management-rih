Ready for review

# G2 pack — F-052 Theme version 3, light slate theme on every screen — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001), and to the coordinator.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/052-theme-version-3-light/spec.md` | `58cf2534580d2b09c71cf9f1c880e6d926553dda3492b6f0c607bcc0be9fa1cf` |
| `specs/052-theme-version-3-light/clarifications-pending.md` | `e0719ac8613f2224a30df9ab7335517fdcc7c86a4f8401a520a5fb88e4efa34a` |
| `specs/052-theme-version-3-light/checklists/requirements.md` | `26c76442841ef77a3a19c2f9b9384da1e93c16f85fc6892ae3d712ea6c8f2991` |
| `.specify/feature.json` | `7f5347355a925d3dd4fd874406ccae4c630786b457e3713e6316e9935fda8fe3` |

**Observed**: hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- **Every screen gets theme version 3** (owner, 8 Dec 2026): the shell, Home, sign-in, the register, interactions, the Ask pane, the style guide and the proving pages. FR-013 names each screen.
- **Type and colour only**: page title 18/500, section headings 13/500, body, navigation and tables 12/400, metadata 11/400, KPI numbers 20/500; slate text `#465469`, `#596779`, `#667085`; sans-serif everywhere; sidebar `#F1F6FB`, selected `#E3ECF7`; navy primary buttons with white labels.
- **Nothing moves or shrinks** (FR-011): sidebar width, columns, row heights, controls, icons, padding and gaps stay as they are, with 0 px difference checked on every screen at 1440 and 390.
- **The sampled values are shown to you in FR-007**, each with a hand-calculated contrast ratio. Three fail and will be adjusted (FR-009): the warm accent bar on the selected item and the three progress-bar colours.
- **Proof**: 6 screenshots per screen (light, dark, contrast × 1440, 390) beside a redrawn version 3 target, the contrast report and accessibility checks. No speed test (WVR-PERF-01). Spec: 5 stories, 25 FRs, 2 NFRs, 10 SCs.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS §9.1 caution 2, §9.2 (with the owner's departure, below), §9.3 (look), §9.7; NFR-UX-01, 03 to 07; NFR-SEC-D07; NFR-INT-09, 10; SIM-PRN-08; design reference §1.1, §2, §3; BI-02; FE-26, 27, 29, 30; FE-33 (size check runs) |
| Deferred | NFR-PERF-02, NFR-PERF-11, FE-31, FE-32: to the end-to-end pass before F-036 (WVR-PERF-01, owner 8 Dec 2026) |
| Out of scope | Power BI and Teams tab themes (NFR-UX-07's other surfaces): their own features |

## 4. Review results

- **Observed**: the requirements checklist has 16 of 16 items ticked after 2 iterations.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 13 lines marked "assumed - pending review" (Q1 to Q5). `clarifications-pending.md` ends `assumed=5 open=0`.
- **Observed**: `check_gate.py --gate G1` and `--baseline` passed in this session.
- **Observed** (grep): no client name in the spec or the questions file.
- **Not run**: no independent E-review and no traceability script yet.

## 5. Assumptions and open questions

**Baseline departure for you to confirm (G02 note, OI-F052-01).** FS §9.2 lists `font.size.body` as "14–16 px" and `color.text` as "Near-black". Your decision sets body text to 12 px in `#596779`. Because your values are exact and you own the baseline content, the spec records them as your decision, as F-051's sentence case was. Please confirm at G2. A baseline change note for FS §9.2 is yours as baseline owner, not a blocker.

**Decided by you on 8 Dec 2026 (Source, not assumed)**: the five text roles and colours; sans-serif titles and KPI numbers; sidebar and selected values; navy buttons with white labels; no layout change; all screens; no speed test.

**Contrast found while writing the spec (Inferred, the agent's hand calculation)**:

| Pair | Ratio | Needed | What the spec does |
|---|---:|---:|---|
| `#667085` secondary on white / canvas / sidebar | 5.0 / 4.6 / 4.6 | 4.5 | Kept |
| `#667085` on selected `#E3ECF7`, table header, chip, attention pill | 4.2 to 4.4 | 4.5 | Q2: body colour `#596779` there |
| White on navy `#28375D` | 11.7 | 4.5 | Kept |
| Accent bar `#DF9271` on `#E3ECF7` | 2.1 | 3.0 | FR-005 and FR-009: adjusted, or a second non-colour mark |
| Progress bars green, amber, grey on the track | 2.2, 1.6, 2.1 | 3.0 | FR-009: moved to the nearest passing value in the same hue; the plan lists both |

**Assumed defaults, pending your review**:

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q1 Text you did not size (row titles, labels, chips, KPI labels) | Mapped to your five sizes, weights and colours by the FR-003 table | Uses only your values | B: flatter (everything body or metadata); C: you name each |
| Q2 Secondary colour on tinted surfaces | Takes your body colour `#596779` there | Keeps your values and the layout; passes 4.5:1 | B: one darker secondary everywhere (changes your value) |
| Q3 Dark and contrast sets | Derived from your light roles in the same slate and navy family; listed in the plan | All three sets look like version 3 | B: keep F-051's green and amber dark sets |
| Q4 Mid-build review | Coordinator compares the first screens with the target; you review at G5 | No wait for you mid-build | B: you review mid-build (the build waits) |
| Q5 When the target is drawn | Plan stage, in the G3 pack | You see the picture before any screen changes | B: first build task |

**Assumptions to check**: A-01 (F-051 and F-016 merged and reused), A-02 (screen list complete for today's base; the rebase adds later screens), A-03 (sampled values are proposals), A-04 (ratios hand-calculated; the report is the proof), A-05 (no new dependency; a new token name would need an ADR and a G3 change request), A-06 (the first-load size check still runs).

**Assessments triggered before G3**: none of D11, D12, D14. The cost model (D13) states zero with the reason. No regulatory row is proposed; the compliance owner decides applicability.

## 6. Changes since last approval

First G2 for F-052.

## 7. Agent self-check

- A1, A4 and A6 were followed. No human-owned file was edited.
- The specify list in `prompts/author-self-check.md` was applied: every cited id has a coverage row; owner numbers are restated in the requirements (18, 13, 12, 11, 20 px; 500 and 400; every hex value; 264 and 72 px; 18, 20, 16 px icons; 1440 × 900 and 390 × 844; 4.5:1 and 3:1); every FR has an observable scenario; no integration touchpoint (none is used); the AI flag is No (nothing in the hub is written, decided or suggested by AI); questions have defaults in `clarifications-pending.md`; the manifest's decisions are applied.
- The feature folder was created by hand because `create-new-feature.sh` was not approved to run; the branch `sdd/F-052` was already checked out.
- Agent context file update: skipped (AGENTS.md rule: never ours to write).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm OI-F052-01 (12 px body against FS §9.2), the sampled values in FR-007, and Q1 to Q5; then approve G2.

Waiting for human decision on G2.
