Needs input

# G2 pack — F-006 Access Model — prepared by agent for human review (after spec gate feedback 2)

The spec applies decisions D1 to D5 and the worth-fixing items of feedback 1 and 2 (the two feedback files carry the same decisions). Nine defaults (Q1 to Q9) plus P-06a, P-06b and A-09 were applied without a person and need your confirmation (section 5). Q10 is now your decision D2. `spec.md` holds 0 `[NEEDS CLARIFICATION]` markers; open = 0.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/006-access-model/spec.md` | `1edfa82b8ac974a63ca3378c5ec4d12b9416ba4d457dc778c407296deec24a18` |
| `specs/006-access-model/checklists/requirements.md` | `f039a3cdcb9805361957fd4b93e3adf0601bfb6ce8d12a46e7830ea961f954d0` |
| `specs/006-access-model/clarifications-pending.md` | `67b400e9ad651142d219fbddfd94760745b955d8cb75e2b0deb6ee92f5c155e3` |
| `.specify/feature.json` | `08351a90fc8b51e5b30064b5d023c778ddcfe018a60152751ebc36539930cf1b` |

## 2. Summary in five lines

- Access is decided on every request by role, action (view, create, edit, approve, export, delete), scope, sensitivity and field. Roles, scopes and clearance come from the groups in the signed-in user's token (D2, FR-032); no per-request directory call, no new Graph permission. This extends F-004; it does not replace it.
- Scope vocabulary is F-005's: `network`, `retail-facing`, `hub-wide`, `network-and-retail-facing`. A record or link across the first two is visible only to a user holding both (D1, FR-014).
- The compliance reviewer exports audit and access reports only; the hub administrator exports configuration only; neither touches business records (D5, FR-004, FR-006). One log entry per request, with the record count; the administrator's settings repair is not blocked by a failed log write (FR-017, FR-028).
- F-008 contract: fixed role identifiers, four events through `SecurityEventSender`, `adminRole=`, `door=...;requestId=...`, and the elevation, access-report and end-early surfaces in the ring-fencing pack (D3, FR-033 to FR-036). Access receipts are in scope (FR-038).
- One synthetic user set derived from the identity seed; the 39 (SIM §6.2), 45 (SYN §5.3) and 43 (seed) counts are a stated decision: keep the larger set and mark the difference (D4, FR-019).

## 3. Feedback points and where each is applied

| Feedback point | Applied in |
|---|---|
| D1 link scope; replace "stricter of" | FR-014; Story 3 scenarios 5, 5a; Story 2 scenario 10; SC-008 |
| D2 source of truth; rewrite FR-032 | FR-012, FR-031, FR-032; Story 1 scenario 15; SC-012 |
| D3 F-008 contract | FR-033 to FR-036; Story 4 scenarios 5, 12, 13; Story 6 scenarios 3, 5; SC-016 |
| D4 one user set; 39 vs 45 stated | FR-019; Story 5 scenario 1; SC-017 |
| D5 export and logging; FR-017 exception | FR-004, FR-006, FR-016, FR-017, FR-028; Story 1 scenario 11; Story 4 scenarios 1, 10 |
| F-012 job actions mapped to six actions | FR-025; A-09 |
| FR-028 to FR-032 in order | Done; FR-028 to FR-032 follow FR-027 |
| NFR-002 given a test | Story 1 scenario 16; SC-015 |
| Platform side as sandbox checks, settings must match | FR-037; Story 3 scenario 10; SC-019 |
| Access receipts (proposal, small) | FR-038; Story 4 scenario 14; SC-018 |

**Reviewer note (one point not followed in full):** feedback says receipts for "every allow or refuse decision". The spec carries a receipt on every entry the log already holds (restricted and ring-fenced reads, opinion-field returns, exports, changes, refusals). A receipt on every allowed read would log the reads Q1 leaves to Microsoft 365 audit and break FS-ACC-08's split. You may widen it (P-06a option B).

## 4. Trace coverage

**Observed** from the spec's coverage table: 90 rows, of which 49 covered, 23 partial and 18 out of scope. Each partial or out-of-scope row names its reason or carrier.

- FS-ACC-01 to 05 and 11 covered. FS-ACC-08 partial (hub log here; Microsoft 365 audit join is F-008, Q5). FS-ACC-06 (F-019), FS-ACC-07 (F-007), FS-ACC-09 (F-009) out of scope.
- Out of scope also: NFR-SEC-A05, L03 (F-008), NFR-RF-04 (F-036), IT-31 to IT-33 and IT-18, BRU-03 (P-02), NFR-SEC-A08 (P-03).
- Added by feedback: F-008 expectations, F-012 job actions, F-043 and F-008 user sets, platform side, access receipts, F-004 groups rule.

## 5. Defaults applied (assumed - pending review) and open items

| Question | Default applied | What changes if you pick another option |
|---|---|---|
| Q1: which reads the hub logs | B: Ministerial – restricted, ring-fenced scope (placeholder `retail-facing`), opinion-field returns | A: smaller log, opinion reads unlogged. C: every read, drops the Microsoft 365 audit split |
| Q2: who changes scope or sensitivity | A: S&E lead only, within their scopes and clearance; children and links follow (link rule now per D1) | B adds data stewards. C keeps F-005's refusal |
| Q3: who holds the column profile | A: Engager, Relationship Owner, S&E Lead (placeholder setting) | B: S&E lead only. C: every reading role |
| Q4: Engager "own", "shared", "own views" | A: own = responsible person; shared grants nothing | B: linked internal person. C: wider export |
| Q5: "who saw what" scope | A: hub log here; Microsoft 365 join in F-008 | B: depends on CON-12. C: fails FS-ACC-08 |
| Q6: settings unreadable or incomplete | A: fail closed; administrator can still repair | B: last good copy. C: placeholders |
| Q7: totals, facets, cursors | A: over visible records only | B or C leak existence |
| Q8: reads of the log | A: every request logged | B: refusals only. C: none |
| Q9: administrator self-grant | A: refuse and log, judged on the groups in their own token | B: allow with flag. C: second approver |
| P-06a: receipt reach | A: entries the log already holds | B: every allow and refuse |
| P-06b: role identifier strings | A: `engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive`, `hub_administrator`, `compliance_reviewer`, `support_admin` | B: F-008's strings (F-008 files are not on this branch) |
| A-09: F-012 job actions | A: `edit` on configuration | B: a seventh action |

Decided, not defaults: Q10 (= D2), D1, D3, D4, D5.

Open, for a person:

| Item | Owner | Due |
|---|---|---|
| P-01 proposals (FR-020 minimum cases; refusing an incomplete rule set; record count in export entries; an action fails when its log entry fails; search counts as a masking route; union of rights for several roles) | Tech lead, security lead | G2 |
| P-02: carrier for BRU-03 | Product owner | Next replanning |
| P-03: carrier for NFR-SEC-A08 | Product owner | Next replanning |
| P-04: classify a user's access attributes as `general-personal` | Compliance owner | Before G3 |
| P-05: glossary terms | Glossary term owner | Before G5 |
| A-02, A-03, A-04: placeholder scopes, profile holders, clearances (FS O3) | Compliance owner | Before client release (G7) |
| A-05: board report readers get no role (FS O5) | Product owner | G2 |
| A-07: retention of the hub log | Compliance owner | Before G3 |
| A-10: F-008 plan, handoff and `staff-accounts.ts`, and F-043 `simulation-cast.ts`, are not on this branch; FR-033 to FR-036 follow the feedback text | Tech lead | G3 |
| Assessments due before G3: D14 (ring-fencing and residency), D12 (privacy and automated decisions), D11 (CON-08 and CON-01 updates), E09 (AI touchpoints) | Compliance owner, architect, security lead | Before G3 |
| Regulatory rows REG-001, 002, 003, 004, 005, 007, 009: candidates only | Compliance owner | Open |

## 6. Changes since last approval

There is no earlier approval. Since the first G2 pack: feedback 1 and 2 applied as in section 3; Q10 became decision D2; FR-033 to FR-038, SC-015 to SC-019, Story 3 scenarios 5a and 10, Story 4 scenarios 12 to 14, Story 1 scenario 16 and Story 6 scenario 5 added. Impact on other features is in `specs/006-access-model/review/impact.md`.

## 7. Agent self-check

- **Observed**: `shasum -a 256` produced the hashes in section 1 after the last edit; `grep` counted 0 `[NEEDS CLARIFICATION]` markers and 90 coverage rows (49, 23, 18).
- **Inferred**: the spec already met feedback 2 point by point (section 3); not re-verified by an independent reviewer.
- **Not run**: `check_gate.py`, an independent E01 review, and build, test, lint, type check, scan, residency and graph-scope checks (this stage writes a specification only).
- No human-owned file was edited. No agent context file was updated. `INJECTION-SUSPECT`: none.

## 8. Recommendation

**This is the agent's recommendation, not a decision.** Confirm or change Q1 to Q9, P-06a, P-06b, A-09 and P-01. No marker remains. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/006-access-model/spec.md` | Draft, after feedback 2 | `1edfa82b8ac9` |
| `specs/006-access-model/clarifications-pending.md` | Draft, after feedback 2 | `67b400e9ad65` |
| `specs/006-access-model/review/spec-feedback-2.md` | Feedback 2 | Not hashed |

Waiting for human decision on G2.
