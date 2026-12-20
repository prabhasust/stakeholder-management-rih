Ready for review

# G3 pack — F-035 Activity feed and light social features — prepared by agent for human review

Approver: architect (held by the product owner under WVR-001). F-035 is named in DLG-001, so the coordinator may decide
for the product owner. The security lead decides DEC-F035-05. The compliance owner decides OI-F035-01 (D12) and OI-F035-06
(D14) before G7. `spec.md` is unchanged since G2.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/035-activity-feed-and-light/spec.md` (unchanged; G2-approved) | `eb18ffd30520eaab399869a6d22668cbfe057d832ac9fe6aa8dd9bc6175db285` |
| `…/plan.md` | `8321dc8ece985a80c40e61e67a4da39c5bac6919f7e40822cec7817b011ab702` |
| `…/research.md` | `5530f02341874cafafe99fddfab4ed9e15a505ceb573cf9802f7b60595c89918` |
| `…/data-model.md` | `da98af26dc7bac963737a85892c72979ac2e51ab6a9fe21cb4e3afa7230627f6` |
| `…/quickstart.md` | `1585e8d4e0e07c2e98b396f71b85bb0ed995bcc249c4b262c7731e60dcc5ae11` |
| `…/contracts/activity-bff.openapi.yaml` | `332a0e2b2df9572aec4e12d63d3c2fcdd791a9b4992e26b462f43dec41285509` |
| `…/contracts/activity-screens-ui.md` | `e094de6930d3b56f09f5519e48cd62ec22d216cae2b2701a37f3a87cad0d1001` |
| `…/contracts/activity-answer-key.schema.json` | `14e7745ccb0ddd8b229a5ec4a12c801d4241dbb3fb1196b7a922fc51bddb5c08` |
| `…/architecture/ADR-F035-01-activity-doors-over-f006.md` | `1c6ec23d1844b8c2eb2425c4885c3c66e5e28090648711ae0fd3192b21a34268` |
| `…/architecture/ADR-F035-02-activity-entries-written-with-the-change.md` | `8a3146f2c8be08f2378d62adf140a3e7b4969955ea5fe31dfe656f77ba851d59` |
| `…/architecture/ADR-F035-03-party-only-rows-with-deterministic-ids.md` | `e12b6e171bdd59e322c37f8319a36dbd1d6012c6c41b3821849c877f40df867e` |
| `…/architecture/CR-F035-01-record-store-four-tables.md` | `f0a0b7b9b66e7134c8ef44085e3f8a38dc0f6cc19b73a4b02b35c39758e563a0` |
| `…/architecture/CR-F035-02-access-model-party-only-rows-and-rights.md` | `1366c6f2b857cb53b5b868ca53396407209cc508e745eed66ed99673a0d2c430` |
| `…/architecture/CR-F035-03-doors-write-activity-entries.md` | `03c4c4c15ef382761e46a78585aa2a502a8c701dc27506a8cc74e91c46097a1f` |
| `…/architecture/CR-F035-04-record-pages-tabs-and-header-actions.md` | `92bf001e179acf33f5164a3b56b3f680ed06329384eb2ac2af231a59c3bf123d` |
| `…/architecture/CR-F035-05-navigation-item-and-privacy-notice.md` | `b03759875d22e07bd9e4f0e0ecdb2f6a69bc2d26be4679d7ab6cd8f73ceb8144` |
| `…/architecture/CR-F035-06-design-system-feed-patterns.md` | `7e596e038b04dfd9ead492cbd8b9d7d4ae9a18d3b1ad7ccc5d771c14c850e04a` |
| `…/threat-model.md` (D04) | `5e8574b17cba122863442e8d6fa602ca596be7c9426b25559b97dae7ff3dc092` |
| `…/nfr-verification-plan.md` (D05) | `7b6917fc58da738e811ef8d48bf783997a77f81d9423f1fb57d16b303810d14c` |
| `…/test-strategy.md` (D07) | `f583eeb88244e6f99f47892f65e835e472879d464f37328eb3909ee2fb6a98f9` |
| `…/connector-impact.md` (D11) | `d9f8e01039de2e7c063c94801d58ecb7395d7fd6a713b55ef7b8825b1e812280` |
| `…/privacy-assessment.md` (D12) | `5af43bee191d8a0ba737b79279c0df2edaf496028b725fbbaab95dc7455b3e87` |
| `…/cost-model.md` (D13) | `c92abac558ec747e2ca3e2915833e56969250b1abf5541c28f83fc283de1f521` |
| `…/ring-fencing-residency.md` (D14) | `50bcb3c78a0725070f40de8dc0aaf48e2aae16d33bc4ebfa1852e4e7b3b020a3` |
| `…/checklists/open-items.md` | `ff9d4edc68d9295a90e4f84fe635f053b16690f79f750a811ee8dc1e66d2b58b` |
| `…/checklists/spec-changes.md` | `fca6f220a72b673b0503cf4235f3abe8f086700793f5fca9185e1bb06e1df352` |
| `…/checklists/requirements.md` (unchanged) | `9ebeb25e3a3f9e8599eddb47e1508ccb3e585b329f7da8bcd738008a3d0747b3` |
| `docs/architecture/architecture.md` (proposed change: new §21) | `86f03002ed01435cfa238c98eff143893e27f41ecc0cda42c8d4dbc7fa4797b6` |

Hashes are from `sha256sum` and `check_gate.py --hash` on the files as they are now (**Observed**; both give the same
values). The pack itself is not hashed.

## 2. Summary in five lines

1. **10 activity doors** (5 read, 5 write) in the backend. Every feed item is worked out per request over records read
   **as the user**; nothing is copied or cached (ADR-F035-01).
2. **Where changes come from**: a new append-only table `activity`, written as the user in the same change set as the
   change, by the F-014, F-016, F-018 and F-021 doors (ADR-F035-02; CR-F035-03). Commitment changes come from F-021's
   history; "overdue" is worked out. The store's own history cannot be used: users get no field names from it.
3. **Follows, mentions, noted marks**: three tables in SYS-006 (G2 note 3). Rows are **party-only** (F-006's owner-only
   rule widened) and have UUID v5 ids, so a retry gives one row (ADR-F035-03). Mentions carry no text and reach only
   colleagues who may open the record. Nothing leaves the hub.
4. **Six CRs** on merged features: F-005 (tables, RS-25, RS-26), F-006 (rule, rights, surfaces, probe), the writers,
   record pages (registered tabs and header actions), navigation and notice, and the design reference.
5. **Pack 2.18.0** with every FR-029 case and an activity answer key. No new package, service, service identity or cost.

### G2 notes applied

All five G2 "carry into the plan" notes are applied: `plan.md` "G2 notes applied", and `checklists/spec-changes.md`
(no spec edit). The two spec-text tidies (notes 4 and 5) wait for the next spec edit (OI-F035-08).

## 3. Trace coverage

- **Covered**: FR-001 to FR-032, NFR-001 to NFR-003 and SC-001 to SC-010 each map to a plan component and at least one
  test (TS-01 to TS-32) in `plan.md` "Requirement-to-design map". **Observed** by reading the tables.
- `check_traceability.py --feature 035` reports FAILED because `tasks.md` does not exist yet (expected at plan stage,
  **Observed**). It also lists FR-035, FR-036 and FR-055. **Inferred**: these are other features' ids that the spec
  cites, not F-035 requirements.
- **Carried**: 200 users, year-3 volumes and NFR-PRV-01 go to F-036. The 95% speed measure goes to the end-to-end pass
  (WVR-PERF-01). Mention delivery by Teams or mail goes to F-032; the weekly digest goes to F-031; issue writes and the
  issue page go to F-022 (OI-F035-07).

## 4. Review results

No independent E-review of the plan has run. The agent does not arrange its own review (A1 rule 11). Checks run in this
session:

| Check | Result |
|---|---|
| `check_gate.py --feature 035 --gate G2` | PASSED (**Observed**, before and after writing) |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `check_residency.py` | PASSED: 0 region problems; 12 unrecorded locations, none added by F-035 (**Observed**) |
| `check_graph_scopes.py` | PASSED: 0 problems (**Observed**) |
| `check_traceability.py --feature 035` | FAILED: `tasks.md` missing (**Observed**, expected) |
| JSON schema `activity-answer-key.schema.json` | parses OK (`jq empty`, **Observed**) |
| OpenAPI machine parse with `$ref`s | **not run**: running a parser needs an approval this session does not have. Counted by text search (**Observed**): 10 operations; 5 read doors, each with an access-probe id; 20 of 20 object schemas closed; 401, 403, 429 and 503 on every operation. **TS-01 is the first task** (P5 Open) |
| build, test, lint, type check, security scan | not run (no code changed at plan stage) |

## 5. Assumptions and open questions

| ID | For you | Owner | By |
|---|---|---|---|
| DEC-F035-01 | Approve CR-F035-01 (four tables, RS-25, RS-26) and CR-F035-02 (party-only rule, rights, surfaces, probe) | architect; product owner; security lead | G3 |
| DEC-F035-02, -03 | Approve CR-F035-03 (writers) and CR-F035-04, -05 (pages, navigation, notice) | product owner; architect | G3 |
| DEC-F035-04 | Accept CR-F035-06's patterns into `design/design-system.md` (OI-F035-03) | product owner | before G4 |
| DEC-F035-05 | The `activity` table is a **fourth** table, beyond G2 note 3's three; and who writes it. Recommended: written as the user (a); a create-only service identity (b) only if the security lead requires it | product owner; security lead | G3 |
| DEC-F035-06 to -09 | Limits; wording; pack version; interaction entries on organisations. Recommended: as proposed | product owner; synthetic-data owner | G3 |
| OI-F035-11 | A large interaction's entries go in a second change set; if it fails, the interaction is saved without them. Recommended: retry with the same ids, else log for support | architect | G3 |
| OI-F035-01 | D12: staff-behaviour records; Q5. **Restrictive interim stands** | compliance owner | before G7 |
| OI-F035-02 | Sandbox: tables, party-only row security, append-only | architect; security lead; a person | first sandbox run |
| OI-F035-04, -06 | Retention of a leaver's rows (DC-10); D14 confirmation (not recorded as confirmed) | compliance owner; security lead | before G7 |
| OI-F035-05, -07 to -10 | E09 writing audit; hand-overs; spec text; glossary; roadmap brief | as `open-items.md` | as `open-items.md` |

Assumptions (most restrictive where a source is silent): no count on the feed; a new canary in a Retail-facing interaction
subject; the user's own sent mentions appear under "All" only. Options for each item:
`specs/035-activity-feed-and-light/checklists/open-items.md`.

**Findings worth your attention** (**Observed** in the code):
- The store history that users may read has no field names, and seeded rows have none. A feed of "what changed" needs its
  own table (DEC-F035-05).
- F-013's generic record doors are read-only and F-022 is not merged, so issue changes come only from the pack until
  F-022 calls `activityWriteOf`.
- The person, organisation and commitment pages hard-code their tabs and actions; CR-F035-04 adds registries instead of
  F-035 editing each page.
- F-006 `Problem` has no `reason` property, so refusals use `type` plus `field`; no type was added.

## 6. Changes since last approval

`spec.md`: none since G2. `docs/architecture/architecture.md`: new §21 (proposed).

## 7. Agent self-check

- All 21 constitution principles (1.6.0) are mapped to gate controls in `plan.md`. **Open or waived**, not marked passed:
  P5, P6/P20 (DEC-F035-05), P7's D14, P8, P11's exception (OI-F035-11), P12's 95% measure (WVR-PERF-01), P21's patterns.
- `docs/architecture/architecture.md` §21 has seven text sequences, each with its failure path. It was checked against
  the contract and fixed: result names (`FollowResult`, `MarkResult`), 201 for a mention, refusal fields.
- Plan, data model and contract use one spelling for each field and state (checked by text search).
- The `prompts/author-self-check.md` plan list was applied. It found the second-change-set case that was deferred
  without a name; this is now OI-F035-11, and TS-14 covers it.
- No human-owned file was edited. The agent-context update step was skipped, as `AGENTS.md` requires. The setup script
  was not run because running it needs an approval; the plan was written directly, with no template content lost.
- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

1. Run `/speckit.checklist`, then commission an independent plan review (E02/E03).
2. Decide DEC-F035-01 to -03 and -05 to -09, and OI-F035-11 (recommended: as proposed). Approve G3.
3. Before the tasks are approved, accept CR-F035-06's patterns into `design/design-system.md` (DEC-F035-04).
4. Keep the restrictive privacy interim until the compliance owner decides D12.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
