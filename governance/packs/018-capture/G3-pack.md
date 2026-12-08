Ready for review

# G3 pack — F-018 Capture — prepared by agent for human review (revision 2, after plan feedback 1)

Approver: architect (held by the product owner under WVR-001); the **security lead** for DEC-F018-27, OI-10, OI-02,
OI-09 (DEC-F018-05) and DEC-F018-13; the privacy and compliance owner for the privacy assessment and DEC-F018-26.
`spec.md` is **unchanged**, so G2 stays valid (`check_gate.py --feature 018 --gate G2` passed, **Observed**).

**Due at G3 from the G2 record**: binding condition R1 is designed and tested (plan "G2 approval note" 1; data-model §3;
TS-14); carried item 1 (alert at the first "label not applied") is in ADR-F018-04 and DEC-F018-06; carried item 2 (Key
Entities wording) is OI-F018-01, applied at the next spec edit.

## 0. What changed since revision 1 (plan review pass 1; `review/plan-feedback-1.md`)

| Finding | Change |
|---|---|
| B1 | Opt-in rows record the access they were written under; an "on" lapses when it changes; a new decision archives older rows. **One addition beyond the feedback: DEC-F018-27** (plan "G2 approval note" 1, Reviewer note) |
| B2, B3 | 25 people and 20 attachments, cut to fit 4,000 a column; 27 links, so the largest confirm is 60 writes. No wider column, no higher limit |
| B4, B5 | The user stays in the source people; the item records `origin` (`saved` or `matched`) while New |
| B6 | An unavailable or throttling service never ends attachment retries; alert at 8, then hourly |
| B7 | One per-user source lock shared by save and matching |
| W1 to W9 | Dataverse ownership and role depth; DEC-F018-13 interim now builds **no add-in**; no `note` type pre-filled; attachment states, failed-run counter, one change set for storing, attachment keys checked; contract mismatches; `getCaptureSettings` and TS-47; sign-on success test; threats T-24 to T-26; container diagram |
| W10 | Cross-references and source hashes corrected |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/018-capture/spec.md` (unchanged; G2 text) | `b7c5075083562b57fd5e4dbfd36116d37f9b740df4e7a0a19982af5735d910c3` |
| `…/plan.md` | `b0604abb04eb155486d9460807d1b051e592b468e9220d7d4e2d4b0e1b48cc6c` |
| `…/research.md` | `a9a4fcc14ff2c236bf110f2b19a894581861dcf7f71a19b6cfc9e80f1beeb942` |
| `…/data-model.md` | `da1729c3a4b1b9476449e60515b8e33bb99ca63f74b0b0d70af033e0b07a9126` |
| `…/quickstart.md` | `c03628cdd458ba26238d8d3e4d3b5136e15cbda7f3f75158b24bd314cce770c4` |
| `…/contracts/capture-bff.openapi.yaml` | `e28324ed61386eb09bca0ef47ba0673ac4eff32cf830839242eaea146f40e411` |
| `…/contracts/capture-ports.md` | `0d01bfd0c7b668f604729b5f0a46a83ec26779058b539e37c53df0c496269f8a` |
| `…/contracts/capture-screens-ui.md` | `f0622bb2b3de0e361d5675a73a638a356c929cd4d5a62a511484c65c56f17d69` |
| `…/contracts/capture-answer-key.schema.json` | `9b3abaeab374250c63b7d97b7f5327a59df1a134cbd31e6cd68bd29c53cf648a` |
| `…/architecture/ADR-F018-01-capture-doors-and-owner-only-records.md` | `06af3c376f2d630ba42e774b206bd9041e443443ec363f209ff20bac3f01d149` |
| `…/architecture/ADR-F018-02-calendar-matching-from-the-signed-in-session.md` | `bd2c7fc0d31150896d7d5440c05920ec3f439d1b349982ab3026357ab9a56662` |
| `…/architecture/ADR-F018-03-confirm-through-f016-write-path.md` | `4c2a3415710550f2d93c75b14cca7ff560034d4ae5963274438db15e4fbdd93f` |
| `…/architecture/ADR-F018-04-attachments-by-reference-and-session-retry.md` | `5203e362deb4933d4f0f11f005af23fa10be19570c654e12291433760fec9fd8` |
| `…/architecture/ADR-F018-05-outlook-add-in-and-teams-package-without-new-packages.md` | `069f3de61a112a443fbbe9ed44863a8b13bc03f1a20f1d754495ccd3113546a4` |
| `…/architecture/ADR-F018-06-shared-identity-and-one-interaction.md` | `4d97f79b990b4fce4a014ef9ab79118525f566ba79dd621f5f0eee2b49c453de` |
| `…/architecture/change-requests.md` (CR-F018-01 to -07) | `94ad1c7e0ebe3f487f1532b067a8a9666f498a3d481171db5714717ec025b439` |
| `…/threat-model.md` (D04) | `d8b6eb7064d39744bac8a9459dd70ef9973de2c4508f41e4a8abf4148f405337` |
| `…/nfr-verification-plan.md` (D05) | `648c7d547a6f620dcd45901e0997cb4f24578eaf52a50b41c6946a603c0e3104` |
| `…/test-strategy.md` (D07) | `257d6fd011989b0ff041cd75db8fd27f92f0d6110dbfc2ae2e1344e3bc5427fd` |
| `…/connector-impact.md` (D11) | `c6cd43b1d1907e51951d0b8837952ecc7408fefc38590cf295287f4292226a0e` |
| `…/privacy-assessment.md` (D12) | `2c3e3d8326d2ac01248f4799a95d8f338e4e89dcfe5f5a76915d5993835e747d` |
| `…/cost-model.md` (D13) | `78ea5b839b779bec6bea9221194c19ea77b2717e974a4250893bab47a9bd0d65` |
| `…/ring-fencing-residency.md` (D14) | `fb2c3fe58939458cc02d18ee1a88496ad311bfa649ba5d8811448ddb134073e4` |
| `…/checklists/open-items.md` | `ee6a8ef090b0406cc9648e23502efe37420bdbc9cbfab5f81b0ea1d00b9797b1` |
| `…/checklists/spec-changes.md` (none) | `0022bcd4509b67727e6916c0a62a4470515380bbd0364b142e3056a8c6c7807a` |
| `docs/architecture/architecture.md` (proposed change: §16 only) | `18662a4f405df6e2c81aecf915fe29a44bc65f81e74804e6d14ad77cfa23c7f1` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **Save from Outlook** (Q1): one chosen item's reference; the backend reads that one item as the user and creates one
  capture item holding references and people only. The add-in is built only if DEC-F018-13 is approved.
- **Calendar matching** (Q2; ADR-F018-02): the web app's session tick asks the backend to list the user's own ended
  meetings. The newest opt-in decision wins, and only under the access it was given. No background read, subscription or
  stored token.
- **Review and confirm** (§12.3 without AI, Q4): own items only; people matched at open; "Already recorded" by a hashed
  shared identity; confirm through F-016's write path in one change set of at most 60 writes.
- **Attachments** are stored through CON-05 after confirm. Only references are kept while a file waits.
- **Owner-only records**: the capture item and four new per-user tables.
- **Pack 2.13.0** with 36 capture cases and the answer key.
- **Seven change requests** on merged features. No new package, service, Graph scope, background job or cost.

## 3. Trace coverage

FR-001 to FR-045, NFR-001 to NFR-003 and SC-001 to SC-013 each map to a component and at least one test (TS-01 to TS-47)
(**Observed** by reading; the trace script runs after tasks).

Partial: FS-CAP-03 and NFR-PERF-07 (signed-in users only), FS-CAP-06 and FS-CAP-07 (AI parts are F-020's), FS-CAP-10
(own figures only), IT-09 (OI-07), FS-INT-05 (OI-11).

**Depends on your answers**: without DEC-F018-05, Story 1 sc. 8 is Partial; without DEC-F018-13, FR-039, Story 1 sc. 11
and the Outlook action of FS-CAP-01 are not met.

**Limits from the caps** (DEC-F018-15): people beyond 25 are not proposed or compared for "Already recorded"; files
beyond 20 on one email are not stored by the hub, and the review says so (against FR-004 and FR-021).

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 018 --gate G2` | **passed** (Observed) |
| `check_gate.py --baseline` | **passed** (Observed) |
| Spectral lint of the contract (`npx --yes @stoplight/spectral-cli@6.17.1`, `.spectral.yaml`) | **not run**: permission refused. **The coordinator runs it** |
| Contract parse with `$ref`s | **not run**. Text counts (Observed): 16 `operationId`; 24 objects and 24 `additionalProperties: false`; 401, 403, 429 and 503 sixteen times each. TS-01 is the first task |
| Column and change-set arithmetic | **Inferred** (worked in data-model §2.1, §2.2, §9); TS-21 and TS-24 prove it |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review of revision 2 | not arranged by the agent (A1 rule 11) |

## 5. Decisions and open items

| ID | Recommendation | Interim if not decided | Owner | By |
|---|---|---|---|---|
| **DEC-F018-27** | Approve `hub-wide`, `general` labels for opt-in rows (still owner-only). It departs from FR-041 and Story 3 sc. 17 for that table; without it a user who moves scope and back has their calendar read again | Built as recommended: no calendar is read | Security lead | G3 |
| **OI-10** / DEC-F018-21 | Approve the owner-only rule (CR-F018-02 A, RS-21), the lapse of "on" when access changes (feedback: needs no new approval, listed for you), and user-owned Dataverse tables at User depth (departs from MS-17; residual R-07) | Built as recommended (narrows only) | Security lead | G3 |
| **OI-02** | Approve the app-registration change: Microsoft's Teams and Outlook clients may request hub tokens; no Graph scope (threat T-25) | Not changed | Security lead | G3 |
| **OI-09** / DEC-F018-05 | Approve `readChosenEvent`, with CR-F016-06 (OI-11) | Not built; meeting saves need the opt-in | Security lead; privacy and compliance owner | G3 |
| DEC-F018-13 | Allow office.js from Microsoft's host on the add-in page only | No add-in is built | Security lead | G3 |
| DEC-F018-20, -22 to -25 | Approve CR-F018-01, -03 A, -04, -05, -06 | — | Architect; product owner | G3 |
| DEC-F018-09 | Pack 2.12.0 → 2.13.0 | — | Synthetic-data owner | Before implement |
| DEC-F018-08 | Store-level guards before several backend instances | One process | Architect | F-011 plan |
| DEC-F018-19 | [Confirm] Microsoft facts in the sandbox | Simulated only | Architect (a person runs it) | Before the first sandbox run |
| DEC-F018-26 | Collection notice for outside people | No notice | Privacy and compliance owner | Before G7 |
| OI-01, OI-04 to OI-08, OI-11, OI-F017-03, OI-F018-01 | As `checklists/open-items.md` | As listed | As listed | As listed |

### Plan defaults you confirm by approving

DEC-F018-02 (10-minute tick), -03 (matching limits), -04 (4,000-character notes), -06 (hourly rate after 8), -07 (alerts
through F-008), -10 (automatic-reply prefixes), -11 (page 25, "999+"), -12 (scope and sensitivity mapping), -14 (no Teams
library), -15 (25 people, 20 attachments, 27 links), -16 (open is a POST), -17 (rate range). Already decided by the
coordinator: -18 and the rules of feedback 1.

Plan assumptions: hidden-tab timers keep the tick; seeded opt-in rows decided at T − 30 days; an email's `occurredAt` is
its received time, a meeting's its start.

### Spec proposals and assumptions due at G3

| ID | In short | Owner |
|---|---|---|
| P-01 | Match and propose only people the user may open | Security lead |
| P-02 | Matching off by default; offered items stay after opt-out | Compliance owner |
| P-03 | Meeting body not copied | Compliance owner |
| P-04 | Dismissed meetings not offered again; a re-save is a new item | Product owner |
| P-05 | "Already recorded" takes status Confirmed | Product owner |
| P-06 | File attachments ticked by default | Product owner |
| P-07 | Own rate on the profile page; how items count | Product owner |
| P-08 | Team pre-filled only when one; sensitivity never | Compliance owner |
| P-09 | Capture only for create roles (already decided under DLG-001; review before G7) | Product owner |
| P-10 | Automatic replies flagged, not dropped | Product owner |
| P-11 | "Label not applied" shown and retried | Product owner |
| P-12 | Inline images unticked | Product owner |
| P-13 | "Add notes" in the capture inbox | Product owner |
| P-14 | `note` becomes a source type | Tech lead |
| P-15 | Failed Teams sign-on shows no data | Security lead |
| P-16 | Opt-in, read point and waiting references survive a restart | Tech lead |
| P-17 | Canary sweep, access plant, start command, probe | Tech lead |
| P-18 | Smaller restrictive rules (listed in the spec) | Product owner; security lead |
| P-19 | What follows from owner-only. Its "unreadable opt-in is off" does not arise under DEC-F018-27 | Product owner; security lead |
| A-01, A-02, A-04 | Reuse of earlier features; records in the store; Teams proof by a person | Tech lead |
| A-03, A-07 | No expiry of waiting items; leavers' items shown to nobody | Compliance owner |
| A-05 | Sentiment and deadlines come with F-020 | Product owner |

## 6. Changes to `spec.md`

None (`checklists/spec-changes.md`). `review/impact.md` lists what the next spec edit should record.

## 7. Constitution check

All 21 principles mapped (`plan.md`). No breach claimed, no waiver. **Open**: P5 (contract lint and parse) and P7
(OI-10, DEC-F018-27). **Conditions**: P6 (OI-01, OI-02, DEC-F018-13, DEC-F018-27), P9 (Outlook residency, F-017 OI-03 /
REG-002), P12 (WVR-PERF-01), P15 (DEC-F018-13, DEC-F018-14). P21 is review-only, before G5.

## 8. Recommendation

Approve G3 only with the **security lead's decisions at this gate** recorded in the approval:

1. **OI-02** — app registration for Teams and Outlook clients.
2. **OI-09** (DEC-F018-05) — read one chosen event without opt-in.
3. **OI-10** — owner-only rule, the opt-in lapse and the Dataverse settings.
4. **DEC-F018-27** — opt-in row labels.
5. **DEC-F018-13** — office.js.

DLG-001 does not delegate these. Where one is left open, the interim in §5 applies. Run the Spectral lint, then
`/speckit.checklist`.

## Delegations

None in this revision. Revision 1 used two forks in role B04 (threat, privacy, ring-fencing, connector documents; test,
NFR, cost, quickstart and architecture documents), verified by the parent at the time.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/reviews/plan-review.md` | Pass 1 | `6bc0f0892df4` |
| `specs/018-capture/review/plan-feedback-1.md` | Feedback 1 | `eaffec4fa441` |
| `governance/approvals/018-capture/G2.yaml` | 2026-12-08 | `ac84a6d6ffd1` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `prompts/apply-feedback.md`, `prompts/author-self-check.md` | Unversioned | as on this branch |

Waiting for human decision on G3.
