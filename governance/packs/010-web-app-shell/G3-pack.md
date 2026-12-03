# G3 pack — 010-web-app-shell — prepared by agent for human review

**Needs input** — the design rests on fifteen decisions (DG-01 to DG-15 in `plan.md`; DG-02 is now decided) that only a person can make. DG-01, DG-03 to DG-09 and DG-13 to DG-15 are due at G3.

## 1. What you are approving

Hashes computed in this session with `shasum -a 256` (after plan feedback 1 was applied). Re-run `python3 governance/scripts/check_gate.py --hash` before approving.

| File | SHA-256 |
|---|---|
| `specs/010-web-app-shell/plan.md` | `5d9c0a90b723ec6fed65923ee14febe014abdb8b19a13831752bfbbe7c3ad309` |
| `specs/010-web-app-shell/research.md` | `695c6fa2dc057d65887cf8ef35fcb4b7618125273c784cc4398bdde7345cac4d` |
| `specs/010-web-app-shell/data-model.md` | `f894eed7d9263e942da32a0cf2090966bddc47a8b0dc7eb1f0fc45af7ecd9d04` |
| `specs/010-web-app-shell/quickstart.md` | `b97d13cd79105c2be7437981b23cac1ffa51ce2b287af33cc320cdaf7766cff4` |
| `specs/010-web-app-shell/contracts/bff-me.openapi.yaml` | `aaafca25b4657e071a927907f2ea99b0854b086765c19e503e643e380d65f311` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | `e9ac2dac18a8880b491cdc29f0b597056df6d5511ffce64de97d10f45d8fd8e7` |
| `specs/010-web-app-shell/contracts/shell-answer-key.schema.json` | `5f2e909dd2466bfa53e2edff68c9331e02f0fa24b3c38cfc3fa4c45a66ea3a8e` |
| `specs/010-web-app-shell/contracts/design-tokens.schema.json` | `3e23a186c3175b431f996683487362e6401319d8f0813fb74de99e1e7aa6573e` |
| `specs/010-web-app-shell/contracts/contrast-report.schema.json` | `3b5fd2b2caf4f9b024c68c03a3035075a3d428921c498b3db5e3eb58b67cc52f` |
| `specs/010-web-app-shell/contracts/shell-ui.md` | `dc56315f67fafd798978a5dfc5c66171570bcc40d239d7f83c990f97c3bf4998` |
| `specs/010-web-app-shell/architecture/ADR-F010-01-api-me-roles-and-mode.md` | `deb84af07a4914c2c0f90d287bb680991b59dd08929e1329cd4c4e886190f27c` |
| `specs/010-web-app-shell/architecture/ADR-F010-02-profile-schema-1-1-0.md` | `58be5425fec5630fcf993806c02e94fb6c70fe92b3d17451fe31d236ad4f6ba0` |
| `specs/010-web-app-shell/architecture/ADR-F010-03-routing-and-teams-without-new-packages.md` | `af2091e0f8880197603dd9b44e67dbd2a45b6205ba5f19323706347ea71900e9` |
| `specs/010-web-app-shell/architecture/ADR-F010-04-design-tokens-package.md` | `674effe1acae909c4361e9e73ba0ff0789c0fab3338f294f77c79cdc583636c1` |
| `specs/010-web-app-shell/architecture/CR-F010-01-api-me-and-profile-1-1-0.md` | `efb3f08ac8018b5b659227e8a3d8cfcf3085131fb2e3a16d2ea96b52735a681b` |
| `specs/010-web-app-shell/threat-model.md` | `ab3331f8e9fdc2a5eefc812fa354700f73eb429c58a958f51cec15f64081e31c` |
| `specs/010-web-app-shell/test-strategy.md` | `4a9076ebfec3a348346b92e1f112d0f93b390d07945572d6cec2bb2652ba724e` |
| `specs/010-web-app-shell/nfr-verification-plan.md` | `0e57836fecfdc3d37669c44e8b416cf8526f1d510fcb2b5cf7e383c821f63521` |
| `specs/010-web-app-shell/cost-model.md` | `898492c4022fc13cd0132aa75cb44518c6ef35c893c175bfb84cbe5e9a0daaf4` |
| `docs/architecture/architecture.md` (proposed change: new "F-010 web app shell" section, scope and layout lines) | `64b7bba67a60108c0c7397fb19a81e29f7b544916c2ab0cb69bfe15572f3bba3` |

`spec.md` is unchanged since G2 (`f8d8e959c8ae…`, the same as the G2 record). No D11 or D15 because no connector or mock is added. No D12 or D14 because the spec's governance flags do not call for them (plan Constitution Check rows P7 and P8).

## 2. Summary in five lines

1. The shell is a frame with four zones and a status strip. The strip shows "SIMULATED DATA" and hides it only when both the web app and the backend say `live`. It replaces F-004's `SignedInHome`.
2. Roles come from a new profile setting, `identity.hubGroupRoles`, keyed by the F-006 role identifiers (the FS §2.2 names are display labels), read by the backend and returned in `GET /api/me` 1.1.0. The web app calls `/api/me` at sign-in, on window focus at most once a minute and after a 401/403, never on a page move. An account whose groups grant no role (the board-reader group) is refused by the backend as `not_allowed`.
3. No new package. Routing uses the History API. The Teams host, theme and deep link are read from the tab address. FS §9.2 tokens move into the new shared `packages/design-tokens/`, which also produces a contrast report; profile overrides accept only `#RRGGBB` colours.
4. The pack generator writes a shell answer key. It also moves one storyline account to the relationship-owner group, so every role has a single-role account. This makes pack 2.3.0 and seed GEN-004, and a person must review GEN-004.
5. There is one public API change and one schema change, with ADRs and change request CR-F010-01. F-004's files are not edited.

## 3. Trace coverage

- Covered: FR-001 to FR-031 (in number order, plan "Requirements traceability") and SC-001 to SC-008 (test-strategy.md §3). Every NFR in the spec's table is in nfr-verification-plan.md.
- Missing: none. FE-33's bundle figure is DG-08. The independent accessibility audit is OI-01 and is not this feature's.

## 4. Review results

- No independent E-review has been run on the plan (E02, E03, E04, E07, E12, E14). These are needed before G3.
- Author self-check found three issues and fixed them: inconsistent decision references, the page-move `/api/me` call contradicting data-model §3.2, and the build-version source missing from the UI contract.
- After plan feedback 1, the author self-check re-read every place that names roles, the `/api/me` call pattern, token overrides and rollback, and made them agree (plan, data model, contracts, threat model, test strategy, cost model, architecture, ADR-F010-01, shell-ui.md).

## 5. Assumptions and open questions (owners)

| ID | Point | Owner | By |
|---|---|---|---|
| DG-01 | Accept CR-F010-01 (`/api/me` 1.1.0, profile 1.1.0) | Architect | G3 |
| DG-02 | **Decided: accept** (plan feedback 1). Setting keyed by F-006 role identifiers; F-006 extends it with group-to-scope and group-to-clearance | Tech lead, security lead | Decided |
| DG-03 | Retail-side probe users → SRIH Engager (Assumption) | Security lead | G3 |
| DG-04 | `regulatory-manager` → relationship-owner group only | Product owner | G3 |
| DG-05 | A rebuild from unchanged code counts as "no code release" | Product owner | G3 |
| DG-06 | Teams theme change shows after a reload (no Teams library) | Product owner | G3 |
| DG-07 | One class component (error boundary) as the reading of FE-03 | Tech lead | G3 |
| DG-08 | Bundle budget (FE-33) | Tech lead | G3 |
| DG-09 | Home empty-state wording | Product owner | G3 |
| DG-10 | Dependency-cruiser rule for the answer key (human-owned file) | Tech lead | Before G5 |
| DG-11 | Review record for seed GEN-004 | Named reviewer | Before the tasks that sign in seeded users |
| DG-12 | Glossary terms | Glossary owners | Before G5 |
| DG-13 | G2 note 5: reorder FR-025 to FR-031 in spec.md at the checklist stage | Product owner | G3 |
| DG-14 | New: FR-012 and the spec edge case read "at the next `/api/me` call", not "at a page move" (spec not edited) | Product owner | G3 |
| DG-15 | New: exact Microsoft Teams host list for `frame-ancestors` (T-19) | Security lead | F-011 plan; constant at G3 |

Carried from the spec: OI-01, OI-02 (raise F-018 Teams SSO at replanning, G2 note 4), OI-03, OI-04, P-01. F-006 is missing as a provider of the mapping; F-011 must serve `index.html` for unknown paths and set the frame-ancestors header; F-018 must set the tab address. All three are in the plan's "Cross-feature dependencies" for replanning.

## 6. Changes since last approval

Plan feedback 1 (`specs/010-web-app-shell/review/plan-feedback-1.md`) applied, all six points. Detail in `review/impact.md`.

1. Token overrides: the schema now enforces `^#[0-9A-Fa-f]{6}$` for all 14 colours and strict patterns for the rest; `url(...)` and anything else is refused. Schema test added (T-08).
2. `/api/me`: at sign-in, on window focus at most once a minute, after a 401/403; never on a page move. Plan, data model 3.2, contract note, architecture sequence, threat T-21 and tests updated.
3. `cost-model.md` rollback now agrees with plan and architecture: one revert, no regeneration, no new review.
4. Threat model: T-19 (framing only by Teams hosts; CSP frame-ancestors; header test) and T-20 (Help link: text only for the UST placeholder, `rel="noopener noreferrer"` for a client address; tested).
5. One role mapping with F-006: `HubRoleId` identifiers in `identity.hubGroupRoles`, `shell.navigation[].roles`, `rolesHeldBy` and `/api/me`; FS names are labels (`HUB_ROLE_LABELS`); F-006 extends the same setting. DG-02 decided.
6. P3, P11, P17 and processing-location notes kept as they were.

## 7. Agent self-check

- Reviewer feedback applied by editing the existing artifacts. `spec.md` was not edited; the two places where its wording is read differently are DG-14 and the role labels (FR-004, FR-006 still satisfied by labels).
- **Not run in this session**: the gate check, `check_residency.py`, `check_graph_scopes.py`, and a machine parse of the two edited JSON schemas (python and node need approval here). The JSON edits were checked by reading only. A parse and Spectral/ajv lint is the first task step. Earlier results (G2 gate check, residency, graph scopes) were Observed in the first plan session and are not repeated here.
- No human-owned file edited; no approval record written. The agent context-update step does not apply (AGENTS.md).
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (agent's, not a decision)

Run `/speckit.checklist` and the E-reviews. Then decide DG-01, DG-03 to DG-09 and DG-13 to DG-15. If they are decided as recommended, approve G3 with DG-10 to DG-12 as conditions.

Waiting for human decision on G3.
