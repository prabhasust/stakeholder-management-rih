# F-048 Ring-Fencing and Residency Assessment (D14) — draft

**Drafted by the plan agent; the compliance owner decides (DEC-05).** No user surface is added (spec flag: No).
This assessment covers the data the pack carries for later ring-fencing tests, and where processing happens.

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Refusal test |
|---|---|---|---|---|---|
| Repository pack, plants, report, seeds | Developer, pipeline, reviewer | Read | Repository access | Item-level: `network` / `retail-facing`; `general` / `sensitive` / `restricted` | Not a product surface |
| Seeds in F-002 mock runs | Mock persona | Read through the mock | `permittedViewers` per record | Item-level | IT-109 at F-036 (DEC-07) |

## 2. Leak checks for later features

| Check | Data this feature provides | Evidence |
|---|---|---|
| Network users never see retail-facing content | 22 retail-facing interactions with their source items; canaries in them | TS-02 placement |
| Restricted content never reaches SaaS, warehouse or reporting | Routing R6 and R7; 12 filter plants | TS-02, TM-F048-11 |
| One user sees a record another cannot, in each Microsoft mock | 20 access plants, at least one per CON-01..CON-12 | TS-02 |

## 3. Where data goes

| Component, store or model | Catalogue or radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| Generator and reconciliation (test list) | Repository tooling | Synthetic | Developer machine or pipeline runner | As accepted for F-003 (synthetic only) |
| Generator with a supplied list | Repository tooling | Real published names, in memory | Data designer's own machine | **DEC-05**: recommended rule "Australian machine only" (review-only) |
| Build-time writer of new content | Coding agent (WVR-002) | Public facts, real organisation names, invented text | Outside Australia | No. Waived by WVR-002, which the product owner decided on 2026-12-01 covers F-048 (**DEC-01**: yes; the waiver text is amended on the base branch to name F-048) |
| F-002 mock runs | `mocks/shared` | Synthetic | Loopback | As the machine |

## 4. Findings

| ID | Severity | Finding | Requirement | Evidence |
|---|---|---|---|---|
| RF-F048-01 | medium | A supplied list holds real people's names; its processing location is not controlled by code | D-Q7, D-Q8; P9 by analogy | DEC-05, decided 2026-12-01: option A, an Australian machine only, a review-only control |
| RF-F048-02 | medium | WVR-002's text in this checkout names F-003 only | Manifest decision 4; NFR-AI-01 | DEC-01, decided 2026-12-01: WVR-002 covers F-048. The text amendment is made on the base branch by a person; the approver confirms it is there before G3 is approved |
| RF-F048-03 | low | Mock access plants are early warning, not proof | NFR-INT-11, GTE-INT-06 | P18 |

## 5. Decision

**Draft:** no hub data and no client data is processed. Every repository output is synthetic. The product owner,
holding the compliance owner role, decided the supplied-list location (DEC-05, option A) and the writer waiver scope
(DEC-01, yes) on 2026-12-01. The same controls apply to the writer: every item is in the audit trail as pending
review, and no client sees the content until the conditions of Manifest decisions 4 and 5 are recorded at F-036.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 2026-12-01 | `8becd454d0de` |
