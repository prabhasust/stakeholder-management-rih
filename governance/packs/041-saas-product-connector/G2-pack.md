Ready for review

# G2 pack — F-041 SaaS Product Connector — prepared by agent for human review

Revision 3: spec feedback 2 checked (`specs/041-saas-product-connector/review/spec-feedback-2.md`). Its text is the same as spec feedback 1, which revision 2 applied. This revision closes traceability gaps that the author self-check found (section 6).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/041-saas-product-connector/spec.md` | `f7b43612dfbd47c5b3b806584a0064ff412611b3e93d957030046dff399f55f1` |
| `specs/041-saas-product-connector/checklists/requirements.md` | `93cb512af1afdae55240c15f98a1729bae82a470d277106ee3651329c7cbb070` |
| `specs/041-saas-product-connector/clarifications-pending.md` | `6d9bd6931543d475a056f3131669df13ccc6fe896aaf5862d8113f82dd876343` |
| `.specify/feature.json` | `723ccc8fdacfcc816b99b7b6f4fc9eda55d11153e74b1052fcc16a88567a03d1` |

Hashes from `python3 governance/scripts/check_gate.py --hash` (**Observed**, this session, after the last edit).

## 2. Summary in five lines

- The SaaS connector (CON-23, SYS-017) acts as the service. SYS-017 has no approved data class (Q1 decided option C), so every send is refused and nothing leaves; the read of changed records works (read half of IT-64). The data class filter is proven with a test-only approved list (IT-48). Every send traces to a named user acting (P19, IT-127).
- A webhook entry point (`POST <hub>/webhooks/saas`) accepts only signed deliveries within 5 minutes. A repeat is acknowledged with no second outcome; an older out-of-order change records `superseded`. A refused delivery is a security event. The entry point is registered with the retail-side probe (IT-65, IT-84, IT-35).
- Failure handling: sends are held aside (F-012) and, at delivery, the filter and location check run again. The connector backs off on 429 and times out under the 10-second slow mode. The health check names the affected function (IT-79, IT-80).
- A SaaS mock with no tenant copies SIM §5.9, applies the seed's scope and sensitivity rules to the service identity (Q8 default), sends signed and deliberately bad webhooks, offers the five fault modes, and is never deployed to a client.
- The seed is generated from the pack, with scope, sensitivity, responsible person and who may see it, and has answer-key entries for every connector test (SYN-SEED-01 to 05, SYN-KEY-06). Live use is out of scope; sandbox is refused while no target is recorded (SIM Q11).

## 3. Trace coverage

**Observed** (from the spec's scope coverage table): **covered** — CON-23, SIM §5.9; IT-64 read half, IT-65, 79, 80, 84, 127; IT-41, 42, 44, 47, 48, 49; SIM-CON-01 to 08 and 10; SIM-MCK-01 to 08 and 10 to 18; SIM-PRN-01, 04, 07, 08, 10, 12, 13; SIM-SBX-01 to 03; SYN-SEED-01 to 05, SYN-KEY-04 and 06, SYN-EXT-01 to 05, SYN-CHK-15 to 17 and 19; NFR-INT-03, 05, 07 to 11, 13; NFR-AVL-11; SAAS-01 to 03, 05 to 09; CF-01 to 05, 07 to 18, 20, 21; IA-07 to 11, 13, 15, 16, 19, 20; AZ-06; DC-01, 03, 05, 06, 13, 14; manifest decisions 2 and 4.

**Partial**: IT-64 send half (SYS-017 has no approved class; OI-01, to G7), IT-35 (webhook door only), IT-101 and IT-102 (SaaS mock only), SYN §8.3 (Pilot volumes deferred), SYN-CHK-18 (SYS-017 only; every backend at F-036), SYN §14 gate 11 (SaaS seed only), NFR-AVL-10 as applied to connectors by IA-10, and SAAS-10 (console display carried by F-047), DC-02 (classes proposed; the compliance owner approves before G3), NFR-PERF-10 (no product limit), NFR-SEC-L01 (refused webhook deliveries only), NFR-AI-08, manifest decision 3 (console is F-047).

**Out of scope, with reason**: IT-40 and SIM-MCK-09 (no sandbox), SIM-CON-09, NFR-INT-02 and NFR-INT-12 (live), CF-06 (SYS-017 acts as the service), CF-19 and CF-22 (Microsoft mocks; sandbox parity), SYN-SEED-06 (assistant mock only), SAAS-04 and SAAS-11 to 13 (need a named product, FS O19).

**Gap — no confirmed carrier**: the SYN §8.3 Pilot volumes (200 records, 40 events) (OI-04).

## 4. Review results

- **Observed**: quality checklist: 16 of 16 items pass. `[NEEDS CLARIFICATION]` markers in `spec.md`: 0. "(assumed - pending review)" lines in `spec.md`: 0.
- **Observed**: independent E01 review pass 1 (`reviews/spec-review.md`): 3 blocking and 7 worth-fixing findings. All 10 are addressed by spec feedback 1 and applied in this revision (see section 6).
- **Observed** (added at the plan stage, G2 condition 3): the latest independent E01 review is pass 3 (`reviews/spec-review.md`, `3e38c7999e0f`): 0 blocking. G2 was approved on 2026-12-05 against `spec.md` `f7b43612dfbd`; its three conditions are applied at the plan stage and listed in `specs/041-saas-product-connector/checklists/spec-changes.md`.

## 5. Assumptions and open questions

| # | Item | Owner | Status |
|---|---|---|---|
| Q1 | Data classes SYS-017 may receive | Coordinator for the product owner | **Decided (spec feedback 1)**: option C, list stays empty; every send refused |
| OI-01 | PARK: whether to record `general` for SYS-017 (Q1 option A); whether the linked stakeholder reference is `general-personal` and may ever be sent (DC-02, DC-14). The IT-64 send half is Partial until then; the reference is never sent | Architect, compliance owner | Open, carried to G7 |
| Q8 | How the SaaS mock applies the seed's access rules (SIM-MCK-16) | Security lead | Default applied (assumed - pending review); see table below |
| OI-02 | SYS-017 residency is a placeholder and its status is `not_approved`; approvals are needed before any real product | Architect, security lead | Not needed to build against the mock |
| OI-03 | Rotation period for the webhook secret and service key (SAAS-07) | Security lead | G3 |
| OI-04 | Carrier for the Pilot volumes of SYN §8.3 | Product owner | Replanning |
| A-01, A-02, A-04, A-05 | Reuse of F-002, F-003, F-008, F-012 and F-043; simulated only; an unknown record is "not found"; the old secret is refused | See spec | Confirm with this approval |
| A-03 | Withdrawn; replaced by Q8 | - | - |
| A-06 | IT-79 and IT-80 sends use the test-only approved list, held only in the test. The alternative was to mark those send parts Partial; the approver confirms | Product owner, architect | **Confirmed** by the approver (G2 record, 2026-12-05) |
| — | Privacy-impact assessment (DC-14 disclosure) and the compliance owner's applicability decision on REG-001, 002, 003, 009 | Compliance owner | Before G3 |

Decided defaults (spec feedback 1; no longer pending): Q2 location (A), Q3 signature with 5-minute window (A), Q4 webhook effect (A, plus `superseded`), Q5 seed size (A), Q6 held sends (A, plus re-check at delivery and "named user acting"), Q7 limits (A).

Assumed default still pending review:

| Question | Default applied | Why | If you choose otherwise |
|---|---|---|---|
| Q8 Mock access rules | The SaaS mock applies the seed's scope and sensitivity rules to the hub's service identity; accepts and returns only items in scopes the service may use; refuses ring-fenced or restricted items | Meets SIM-MCK-16 and SYN-SEED-02 for a service caller; most restrictive; adds no credential, scope or data class | B (service key only) narrows SIM-MCK-16 and needs a recorded deviation; Story 4 scenario 3, FR-019 and the SIM-MCK-16 row would change back to Partial |

## 6. Changes since last approval

No earlier approval. Changes since the first G2 pack (revision 1), all from spec feedback 1:

| Feedback point | Change in `spec.md` |
|---|---|
| 1 (Q1) | FR-010 marker removed; option C applied. Story 1 scenarios 1, 4, 5 and SC-001 now prove refusal, the read half of IT-64, and the filter with a test-only list. IT-64 split into read (Covered) and send (Partial, OI-01 to G7). "Depends on Q1" notes removed. Linked stakeholder reference never sent |
| 2 (P19) | "named hub caller" replaced with "a named user acting" in FR-012, Story 1 scenario 7, Send request entity, Actors table and governance flags; identity recorded with the request identifier |
| 3 (A-03) | A-03 withdrawn; Q8 added (security lead); Story 4 scenario 3, FR-019, SIM-MCK-16 row (now Covered) rewritten |
| 4 | Result `superseded` added: FR-007, FR-008, FR-023, Story 2 scenarios 5, 6, Story 5 scenario 3, SC-004, Webhook outcome entity, edge cases |
| 5 | Filter and location re-check at delivery; held items store only filtered fields: FR-013, Story 3 scenario 1, SC-005, Send request entity, edge case |
| 6 | FR-014 and Story 3 scenario 6: health check through the backend-for-frontend; console part Partial, F-047; NFR-AVL-10 row Partial |
| 7 | Story 6 scenario 4: sandbox with no target or a placeholder location is refused |
| 8 | Governance flags name the privacy-impact assessment (DC-14) and the compliance owner's REG applicability decision |
| 9 | FR-019 cites the exact SIM-MCK ids |
| 10 | This pack's Partial list adds SYN-CHK-18 and SYN §14 gate 11 |
| 11 | Q2 to Q7 marked decided in `clarifications-pending.md`; no "pending review" wording left in `spec.md` |
| "Anything else" | A-06 added (test-only list for IT-79, IT-80 sends) with a reviewer note; manifest decision 3 coverage row added; `review/impact.md` written |

Revision 3 (spec feedback 2 has the same text as feedback 1; all 11 points were checked again and are still applied). The author self-check found and fixed:

| Finding | Change in `spec.md` |
|---|---|
| SIM-PRN-07, 12 and 13 were claimed in coverage, but no requirement cited them | FR-020 and FR-022 cite them; Story 4 scenario 17 added (two builds give the same seed); Story 4 scenarios 1 and 15 cite them; the coverage row is split per id |
| SAAS-06 and NFR-INT-07 were claimed, but no requirement cited them | FR-001 cites both; the NFR-INT-07 row now points to FR-001 and Story 1 |
| "CF-01 to CF-22 (as they apply)" did not list each id | Coverage lists each CF id with its requirement. CF-11 (telemetry) is added to FR-017 with Story 6 scenario 11. FR-024 cites CF-21. CF-06 is out of scope (the connector acts as the service). CF-19 and CF-22 are out of scope |
| NFR-AVL-10's text is about AI services | FR-014, Story 3 and the coverage row now cite it as applied to connectors by IA-10; SAAS-10 is split out as Partial for the console part |
| DC ids, AZ-06, IA-19 and SIM-SBX-02 were cited without a coverage row or requirement | Rows added. FR-016 requires each contract field to carry its data class (DC-03). FR-009 cites DC-05, FR-002 cites SIM-SBX-02 and FR-015 cites IA-19 |
| FR-019 and Story 4 still used SIM-MCK ranges | Exact SIM-MCK ids listed; the SIM-MCK coverage row is split per requirement |

## 7. Agent self-check

- Further fixes in this round: manifest decision 3 (integration console) added to coverage; NFR-AVL-10 split from NFR-AVL-11 so its Partial status is honest; data table adds the requesting user's identity (general-personal); sources table adds the feedback and review files.
- **Not run this session**: `check_gate.py --gate` and `--baseline`. Applying feedback is not a gated stage (`prompts/apply-feedback.md`); revision 1 recorded them as passed.
- No human-owned file was edited. The catalogue is unchanged (`data_classes: []` for SYS-017).
- **Not applicable**: build, test, lint, type check, scan, residency and graph-scope checks. This is the specification stage and no code was written.
- `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: confirm Q8 (option A) and A-06, then approve G2. Spec feedback 1 was written by the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026; the approver may wish to confirm those decisions as their own when approving. OI-01 stays open to G7 and does not block planning.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
| `features.yml` | Draft backlog | `1e6a6a679132` |
| `specs/041-saas-product-connector/review/spec-feedback-1.md` | Spec feedback 1 | `50e333c8d362` |
| `specs/041-saas-product-connector/review/spec-feedback-2.md` | Spec feedback 2 | `d1a751715982` |
| `specs/041-saas-product-connector/reviews/spec-review.md` | Pass 3 (latest; updated at the plan stage, G2 condition 3) | `3e38c7999e0f` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/041-saas-product-connector/spec.md` | Draft, revision 3, 2026-12-05 | `f7b43612dfbd` |

Waiting for human decision on G2.
