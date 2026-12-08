Ready for review

# G2 pack — F-052 Theme version 3, light slate theme on every screen — prepared by agent for human review

Addressed to the coordinator (product owner delegate under DLG-001) and the product owner (also security lead and architect under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/052-theme-version-3-light/spec.md` | `fef2170da7a6e5dd0fca1041914c6f1e9f744a86da8ee56105bab6b52e78370e` |
| `specs/052-theme-version-3-light/clarifications-pending.md` | `14764ec0c417284fd566d111b536107db173b86dc2a5a644ca33a6c7f451e467` |
| `specs/052-theme-version-3-light/checklists/requirements.md` | `6d4150995a194f5552ffd5d67281527f200dfc87a7637dc483ea6b08704b6a84` |
| `.specify/feature.json` | `7f5347355a925d3dd4fd874406ccae4c630786b457e3713e6316e9935fda8fe3` |

**Observed**: hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- **Every screen gets theme version 3** (owner, 8 Dec 2026): small muted slate sans-serif text, light sidebar `#F1F6FB` with the current item on `#E3ECF7`, navy primary buttons with white labels, canvas `#F2F6FC`. FR-013 names each screen.
- **No layout change** (FR-011): declared sizes and breakpoints are held at 0 px (rail 768 to 1199 px, sidebar from 1200 px, bottom bar under 768 px). Widths set by content may follow the smaller text.
- **Every colour role has a value** (FR-007) in light and dark; the contrast set's colours are unchanged. Four sampled values failed 3:1 and are darkened (FR-009): the warm bar and the three progress bars.
- **A published contract changes** (FR-027): a client profile can no longer set a text size. ADR and G3 change request.
- **Proof**: 6 screenshots per screen beside a version 3 target, contrast report, version 2 value check, accessibility checks, layout comparison against `0f299759`. Spec: 5 stories, 27 FRs, 2 NFRs, 11 SCs.

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS §9.1 caution 2, §9.2 (with departures, below), §9.3 (look), §9.7; NFR-UX-01, 02 (no zoom on field focus), 03 to 07; NFR-SEC-D07; NFR-INT-09, 10; SIM-PRN-08; design reference §1.1, §2, §3; BI-02; FE-26, 27, 29, 30; FE-33 (size check runs) |
| Deferred | NFR-PERF-02, NFR-PERF-11, FE-31, FE-32: end-to-end pass before F-036 (WVR-PERF-01). NFR-UX-02's browser and device matrix: F-036 |
| Out of scope | Power BI and Teams tab themes (NFR-UX-07's other surfaces): their own features |

## 4. Review results

- **Independent review, pass 1** (`reviews/spec-review.md`): 6 blocking and 10 other points. All are applied (section 6). Pass 2 has not been run.
- **Observed** (`check_gate.py`): `--gate G1` and `--baseline` passed.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 3 lines marked "assumed - pending review", all for Q6. `clarifications-pending.md` ends `assumed=1 open=0`.
- **Observed**: a temporary vitest file ran the proposed light and dark values through the contrast report's own function and today's pair list, then was deleted. The only failures were pairs the spec removes or lists as decorative. Lowest contrast-set text ratio today: 9.91:1.
- **Not run**: build, lint, type check, security scan and the feature test sets (no product file changed); traceability script.

## 5. Decisions, assumptions and open questions

**Decided by the owner, 8 Dec 2026**: the five text roles and colours; sans-serif; sidebar and selected values; navy buttons with white labels; no layout change; all screens; no speed test.

**Decided by the coordinator under DLG-001 (spec feedback 1)**: Q1 to Q5 (Q3 for the dark set only); no text size in client profiles; colour overrides as today; canvas `#F2F6FC`; the warm bar darkened with no second mark; 16 px field text under 768 px; `design-system.md` brought to version 3.

**Assumed default, pending your review**:

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q6 Primary button label in the dark set | Light navy-blue fill `#A9BCEB`, dark label `#101A33` | The same colour draws bars and selected text on dark surfaces; today's dark set inverts its button too | B: white label on a mid navy; more parts are re-pointed to other colour roles |

**Reviewer notes in the spec, for you to accept or change**:

1. FR-015: links and the focus ring keep their own profile settings, with navy as the default, instead of following brand primary.
2. FR-016: `design-system.md` sections 3, 5, 6 and 10 are updated as well as 1, 4, 8, 9, 12 and 13.

**Found while applying the feedback (look at these)**:

- `#E3ECF7` against `#F1F6FB` is 1.09:1, and today's report requires 3:1 for that pair. The spec lists it as decorative because the bar (3.00:1) identifies the current item (FR-005, FR-018).
- F-010's non-colour check requires weight 700 on the current menu item; version 3 uses 500 (FR-017).
- The risk grid counts stop being large text at 20 px, so they take a dark or white ink by band (FR-007).
- The bottom bar marks no current item today; Home gains `aria-current` and the current look (FR-012).

**Baseline departures (OI-F052-01)**: FS §9.2 body "14–16 px" and "Near-black" against 12 px and `#596779` (owner-decided); page background "White" against `#F2F6FC` (coordinator). The baseline change note is the baseline owner's.

**Assumptions to check**: A-01 to A-06 in the spec.

**Assessments triggered before G3**: none of D11, D12, D14. The cost model (D13) states zero with the reason. No regulatory row is proposed; the compliance owner decides applicability.

## 6. Changes since the first pack (spec feedback 1)

| Point | Change |
|---|---|
| B1 | Real breakpoints; no drawer; bottom bar colours, type and current item (FR-005, FR-011) |
| B2 | Declared sizes held at 0 px; content widths may follow text (FR-011) |
| B3 | Full colour role table; kept meaning colours named; version 2 value check (FR-007) |
| B4 | Contract flag Yes; profiles cannot set text size (FR-027) |
| B5 | Version 3 values are defaults; what drives each part (FR-015) |
| B6 | Contrast set colours unchanged, 7:1 floor (FR-010, FR-018) |
| Worth fixing | FR-018 wording; warm bar adjusted; FR-013 states added; FR-003 rows and catch-all; record page title; canvas departure; FR-023; pinned base and evidence-only layout comparison; `design-system.md` update; 16 px phone fields (FR-026) |

No G2 approval exists yet.

## 7. Agent self-check

- A1, A4 and A6 were followed. No human-owned file was edited. Nothing was committed, pushed or merged.
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Confirm Q6 and the two reviewer notes, run review pass 2, then decide G2.

Waiting for human decision on G2.
