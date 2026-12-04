# Changes to spec.md since G2 — F-009

**None made.** `spec.md` is unchanged since its G2 approval (SHA-256 `78b6708d75b2`, the hash in
`governance/approvals/009-joiners-movers-and-leavers/G2.yaml`). Plan feedback 1 decided DEC-F009-04 option (b)
expressly with "no waiver, no spec change"; every other point was applied in plan documents only.

## Recorded for the next spec revision (not applied now)

| ID | Spec text | Change for the next revision | Decided by | Effect now |
|---|---|---|---|---|
| SC-1 | SC-007 ("exactly one" `permission.change` per observed change) and FR-025 / SC-011 (one `flow.failed` per outage) | "Exactly one" means exactly one **per replica** when hosted, as the G3 replica decision (plan feedback 1, item 4) accepts. The single-replica simulated suite asserts exactly one | Product owner, tasks feedback 1 (`review/tasks-feedback-1.md`, 2026-12-04; analysis I1) | No task change: T042 and T043 assert exactly one (one replica); T021 asserts at most one per replica |
| SC-2 | Q6, Q7, FR-025, FR-027, A-05 marked "(assumed - pending review)" | Clear the marks; G2.yaml decided Q6 and Q7 (analysis I5) | Recorded in G2.yaml | None |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` | G2 approved | `78b6708d75b2` |
| `specs/009-joiners-movers-and-leavers/review/tasks-feedback-1.md` | Tasks feedback 1 | `a33de75376df` |
