Ready for review

# G3 pack — F-018 Capture — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001); the security lead for DEC-F018-05, DEC-F018-13, OI-10 and
CR-F018-02; the privacy and compliance owner for the privacy assessment and DEC-F018-26. `spec.md` is **unchanged** at
this stage, so G2 stays valid (`check_gate.py --feature 018 --gate G2` passed at the start of the stage and again before
this pack, **Observed**).

**Due at G3 from the G2 record**: binding condition R1 is designed and tested (plan "G2 approval note" 1; data-model §3;
TS-14); carried item 1 (alert at the first "label not applied") is in ADR-F018-04 and DEC-F018-06; carried item 2 (Key
Entities wording) is OI-F018-01, applied at the next spec edit.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/018-capture/spec.md` (unchanged; G2 text) | `b7c5075083562b57fd5e4dbfd36116d37f9b740df4e7a0a19982af5735d910c3` |
| `…/plan.md` | `4e427df356919b1c42f8a1b98cec4151fcebf4d6dca49751c120e5bd634fed66` |
| `…/research.md` | `e559e9b31d75cc1131df63282f25ef354f2e38ea6a5ca087aeff30821918aae8` |
| `…/data-model.md` | `c748ba5820853058a0d0ba5132daddac9d1affbcf0d8cde1d5623a417f9fe12c` |
| `…/quickstart.md` | `9ddfc5b2cc00ac4fc87954fb9e342657ed6edb60dbeccb3a964dd532aaa257fc` |
| `…/contracts/capture-bff.openapi.yaml` | `1433841e0d564e5c37d6267bfeb6a93a7dfe8bd841409cc246d1a09da45ea558` |
| `…/contracts/capture-ports.md` | `851489b07cfe408906796efb2498cde571939cd181d0bec4fcacd084842990a0` |
| `…/contracts/capture-screens-ui.md` | `ea236289229e9ba7096755e9997ded378e15eb86ec7057362c43c2117ed4ce9b` |
| `…/contracts/capture-answer-key.schema.json` | `9b3abaeab374250c63b7d97b7f5327a59df1a134cbd31e6cd68bd29c53cf648a` |
| `…/architecture/ADR-F018-01-capture-doors-and-owner-only-records.md` | `c93c84bba668eae529784d23680f957026b5afc0f3708c7b503b578a8720d2ae` |
| `…/architecture/ADR-F018-02-calendar-matching-from-the-signed-in-session.md` | `3fe79bcce30ad3cd90811c5a5d631712ff34b79b1aeb9a8c5ff4426f46aed158` |
| `…/architecture/ADR-F018-03-confirm-through-f016-write-path.md` | `07680a4bf59fd8faeac561fa67213100457857536722fed28aef3fb2c30fe54c` |
| `…/architecture/ADR-F018-04-attachments-by-reference-and-session-retry.md` | `8858c250ff8a87cb30cef11fa6dc73648ea651a74e3247fd98d90929b66798f8` |
| `…/architecture/ADR-F018-05-outlook-add-in-and-teams-package-without-new-packages.md` | `635c19fe56fb3d54338f9da61e4a0345c5a5687ed368c92402824f9f3a96b0ca` |
| `…/architecture/ADR-F018-06-shared-identity-and-one-interaction.md` | `4d97f79b990b4fce4a014ef9ab79118525f566ba79dd621f5f0eee2b49c453de` |
| `…/architecture/change-requests.md` (CR-F018-01 to -07) | `709d6ba2bda38283acf029a2978b1afeb7dc941f51762040cce02fdb39c04203` |
| `…/threat-model.md` (D04) | `e9cf440eaa3006c0a349d367519435cfa3e73d3f7b2cf5092259cfa43b642736` |
| `…/nfr-verification-plan.md` (D05) | `b8a83026ff083dfaec55c1dbcca0fe5df9f0fefea968d5d35d35c2b06522df73` |
| `…/test-strategy.md` (D07) | `bc55b975bc095999aaef3532ea716fb17fd8e71b7ab1001cc86ebcdea6dbabe1` |
| `…/connector-impact.md` (D11) | `b389f4aac0916eb1770e74a22dfb8f88e9cad7b3dface647281cd36fbf578414` |
| `…/privacy-assessment.md` (D12) | `c6c2778e6c67172fce243af02869c5aad6ded64967b92db64868878a1048db08` |
| `…/cost-model.md` (D13) | `b90302d77cee921fa4b448732512d7ff66edb848431609562f3c984668459058` |
| `…/ring-fencing-residency.md` (D14) | `172f83b2a16e10244f229e9db8169ab0f6a0aca06f302d982bcdd560b52a47c7` |
| `…/checklists/open-items.md` | `5afca4f06848e2cbe10ba6222bf2391656dca25abac24eec09ee2299ac1da1b1` |
| `…/checklists/spec-changes.md` (none) | `0022bcd4509b67727e6916c0a62a4470515380bbd0364b142e3056a8c6c7807a` |
| `docs/architecture/architecture.md` (proposed change: new §16, appended; nothing else changed) | `bc399a34dc3ffa106411e21a5c0b3907bc120ab9e877470d200a23421eebec21` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **Save from Outlook** (Q1): an Outlook add-in sends one chosen item's reference; the backend reads that one item as
  the user and creates one capture item holding references and people only, never a body or attachment content.
- **Calendar matching** (Q2; ADR-F018-02): opt-in records are append-only and the newest wins (R1). The web app's
  session tick (at sign-in, then every 10 minutes) asks the backend to list the user's own ended meetings since a read
  point, with that request's token. No background read, subscription or stored token.
- **Review and confirm** (§12.3 without AI, Q4): own items only. People are matched when the item opens, over people the
  user may open. "Already recorded" uses a hashed shared identity and never reveals an interaction the user cannot open
  (ADR-F018-06). Confirm runs through F-016's own write path in one change set (ADR-F018-03).
- **Attachments** are stored through CON-05 after confirm, read again from the mailbox. Only references are kept while a
  file waits, and retries run on the session tick (ADR-F018-04).
- **Owner-only records**: a capture item and four new per-user tables, through one F-006 rule and its records-mock copy
  RS-21 (ADR-F018-01).
- **Packages**: an Outlook add-in and a Teams app package, built and never deployed. Sign-in uses the MSAL library
  already in the project (ADR-F018-05).
- **Pack 2.13.0**: 36 capture cases and the capture answer key.
- **Seven change requests** on merged features (F-005, F-006, F-017, F-016, F-010/F-051, F-043, F-003), all additive or
  narrowing. No new package, service, Graph scope, background job or cost.

## 3. Trace coverage

FR-001 to FR-045, NFR-001 to NFR-003 and SC-001 to SC-013 each map to a component and at least one test (TS-01 to TS-46),
in `plan.md` "Requirement-to-design map" and `test-strategy.md` (**Observed** by reading; the trace script runs after
tasks). Partial in the spec and still partial here: FS-CAP-03 and NFR-PERF-07 (signed-in users only), FS-CAP-06 and
FS-CAP-07 (AI parts are F-020's), FS-CAP-10 (own figures only), IT-09 ("Add me", OI-07), FS-INT-05 (meeting source,
OI-11). Story 1 sc. 8 becomes Partial if DEC-F018-05 is not approved.

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 018 --gate G2` | **passed** (Observed, start and end of stage) |
| `check_gate.py --baseline` | **passed** (Observed) |
| Contract parse with `$ref`s | **not run**: the YAML parser needed a permission this run did not have. Text counts (Observed): 15 `operationId`; 23 objects, each `additionalProperties: false`; 401, 403, 429 and 503 on all 15. **TS-01 is the first task** (P5 Open) |
| Answer-key schema JSON syntax | **passed** (`jq empty`, Observed); 36 case ids |
| Spec Kit `setup-plan.sh` | **not run** (permission refused); `plan.md` was written from the governed template by hand |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review | not arranged by the agent (A1 rule 11) |

## 5. Decisions and open items for you

| ID | Recommendation | Owner | By |
|---|---|---|---|
| DEC-F018-05 (OI-09) | Approve CR-F018-03 part B (`readChosenEvent`) together with CR-F016-06 (OI-11). If you do not, the interim refuses meeting saves for users who have not opted in (`calendar_matching_off`) | Security lead; privacy and compliance owner | G3 |
| OI-10 / DEC-F018-21 | Approve the owner-only rule (CR-F018-02 A, RS-21); it only narrows access | Security lead | G3 |
| DEC-F018-13 | Allow office.js from Microsoft's host on the add-in page only | Security lead | G3 |
| DEC-F018-20, -22 to -25 | Approve CR-F018-01, -03 A, -04, -05, -06 | Architect; product owner | G3 |
| DEC-F018-09 | Pack 2.12.0 → 2.13.0 (T001 re-reads the base) | Synthetic-data owner | Before implement |
| DEC-F018-08 | Store-level one-interaction guard before several backend instances | Architect | F-011 plan |
| DEC-F018-19 | [Confirm] Microsoft facts in the sandbox | Architect (a person runs it) | Before the first sandbox run |
| DEC-F018-26 | Collection notice for outside people in captured mail and meetings | Privacy and compliance owner | Before G7 |
| OI-01, OI-02, OI-04 to OI-08, OI-11, OI-F017-03, OI-F018-01 | As `checklists/open-items.md` | As listed | As listed |

### Assumed defaults you confirm by approving

DEC-F018-02 (10-minute tick), -03 (matching limits), -04 (4,000-character notes), -06 (8 attachment attempts, at least
10 minutes apart), -07 (alerts through F-008 `flow.failed`), -10 (automatic-reply prefixes), -11 (page 25, "999+"), -12
(scope and sensitivity mapping), -14 (no Teams library), -15 (40 people, 20 attachments), -16 (open is a POST), -17
(rate range), -18 (type codes `email`, `meeting`, `note`); and the plan's three Assumptions.

## 6. Changes to `spec.md`

None (`checklists/spec-changes.md`).

## 7. Constitution check

All 21 principles mapped to their gate controls (`plan.md`). No breach, no waiver. **Open**: P5 (contract parse, first
task) and P7 (OI-10). **Conditions**: P6 (OI-01, OI-02, DEC-F018-13), P9 (Outlook residency, F-017 OI-03 / REG-002), P12
(WVR-PERF-01), P15 (DEC-F018-13, DEC-F018-14). P21 is review-only: 17 states at two viewports and three themes are
listed for the picture comparison before G5.

## 8. Recommendation

Approve G3 with the security lead's decisions on DEC-F018-05, DEC-F018-13 and OI-10 recorded in the approval. If
DEC-F018-05 stays open, approve with the interim (meeting saves need the opt-in). Then run `/speckit.checklist`.

## Delegations

Two forks in role B04, same access as the parent: (1) `threat-model.md`, `privacy-assessment.md`,
`ring-fencing-residency.md`, `connector-impact.md`; (2) `test-strategy.md`, `nfr-verification-plan.md`, `cost-model.md`,
`quickstart.md`, architecture §16. **Verified** by the parent: identifiers, test ids, residuals R-01 to R-06, the eight
sequences with their failure paths, and that §16 only appends. Their findings were fixed: probe kind of
`interaction-documents`, the alert wording, a missing pause control in TS-13, source rows, and DEC-F018-26 added.
**Rejected**: one reported decision-number clash (DEC-F018-20 to -25 map one-to-one to the six CRs).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/018-capture/G2.yaml` | 2026-12-08 | `ac84a6d6ffd1` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |

Waiting for human decision on G3.
