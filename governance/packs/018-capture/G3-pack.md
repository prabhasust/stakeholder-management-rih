Ready for review

# G3 pack — F-018 Capture — prepared by agent for human review (revision 3, after plan feedback 2)

Approver: architect (held by the product owner under WVR-001); the **security lead** for DEC-F018-27, OI-10, OI-02,
OI-09 (DEC-F018-05) and DEC-F018-13; the privacy and compliance owner for the privacy assessment and DEC-F018-26.
`spec.md` is **unchanged**.

**Read first**: calendar matching is **not switched on** until the security lead records yes to DEC-F018-27. And while
DEC-F018-05 is also open, **no meeting can be saved by hand** (§5).

**Due at G3 from the G2 record**: binding condition R1 is designed and tested (plan "G2 approval note" 1; data-model §3;
TS-14); carried item 1 (alert at the first "label not applied") is in ADR-F018-04 and DEC-F018-06; carried item 2 (Key
Entities wording) is OI-F018-01, applied at the next spec edit.

## 0. What changed since revision 2 (plan review pass 2; `review/plan-feedback-2.md`)

| Finding | Change |
|---|---|
| N1 | Interim is now **C**: a code switch, off. No calendar is read by matching and no opt-in row is written. Matching is built and tested behind it. DEC-F018-27 is the security lead's yes or no (§8) |
| N2 | **Every kept storable file is stored**; no exception recorded. The user chooses from the live list; references that do not fit the confirm set follow in further change sets, tracked by one remainder row saved with the interaction (data-model §9.2; TS-49) |
| 4,000 characters | Title and names cut as written, and entries added only while the measured JSON fits (TS-24 worst cases) |
| TS-25, read point, R-08 | Opt-in labels stated in the test; only a readable read point is discarded; R-08 now covers a lost and returned capture role, listed in §5 |
| Contract | Unquoted descriptions with commas quoted: the one reported and three more of the same kind. A kept key missing at confirm refuses and saves nothing |
| Found in self-check | Scenario commands were wrong (the engine's command takes `--scenario` and starts no backend): now played by one integration test. Documents list limit 50 → 250; confirm body limit 32,000 → 48,000; a broken table row in the test strategy |

**Two points where the design does not simply do what was asked** (plan, "G2 approval note"):

1. "Hand-saved meetings are unaffected": the switch does not touch them, but they work only if DEC-F018-05 is approved.
2. Files whose references are not written yet show on the interaction as one line with their number, not by name.

### Earlier: since revision 1 (plan review pass 1; `review/plan-feedback-1.md`)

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
| `…/plan.md` | `5b47c4b0a002758943c930cfa2ec8a71f313bae2f8a8b5e66dc6bf3857fdbcba` |
| `…/research.md` | `b1b2ce0c756558cdd73c0bfd2343e3e6854a209e47af0266a87063e6f3acbb44` |
| `…/data-model.md` | `446f61370f83104ecc3a1529dc354a077bbcdebf8ad1ffe048408408c50529a3` |
| `…/quickstart.md` | `ec19b15fca44fc5733e63e79c41b914371bfe2cd1ba805f2042fb9c40e752d90` |
| `…/contracts/capture-bff.openapi.yaml` | `a9d4001b141f18f6d6ba67d41506c968232c8ebb8eb41c60eeceda5e77d0bc12` |
| `…/contracts/capture-ports.md` | `4383573fc5c0851b3fc2c04c0072020e3bda922c3c04707e48633452ce0aaac1` |
| `…/contracts/capture-screens-ui.md` | `a35e06a99936c493aab29b827d54c8098b057b7b5304c56fe60a47383cee191c` |
| `…/contracts/capture-answer-key.schema.json` | `9b3abaeab374250c63b7d97b7f5327a59df1a134cbd31e6cd68bd29c53cf648a` |
| `…/architecture/ADR-F018-01-capture-doors-and-owner-only-records.md` | `06af3c376f2d630ba42e774b206bd9041e443443ec363f209ff20bac3f01d149` |
| `…/architecture/ADR-F018-02-calendar-matching-from-the-signed-in-session.md` | `a6acfd47f21b7141f95d88b23867ee3f11af82ed7dc5aed56283996dc71ae6eb` |
| `…/architecture/ADR-F018-03-confirm-through-f016-write-path.md` | `8b5ae657fb044761bd12916f80be81a6b6099d6c72d079164c40c1d0569e4596` |
| `…/architecture/ADR-F018-04-attachments-by-reference-and-session-retry.md` | `972f713087c3ee36df05cc7d402edab63209132e18013ccb4d01adbab782cc4d` |
| `…/architecture/ADR-F018-05-outlook-add-in-and-teams-package-without-new-packages.md` | `069f3de61a112a443fbbe9ed44863a8b13bc03f1a20f1d754495ccd3113546a4` |
| `…/architecture/ADR-F018-06-shared-identity-and-one-interaction.md` | `4d97f79b990b4fce4a014ef9ab79118525f566ba79dd621f5f0eee2b49c453de` |
| `…/architecture/change-requests.md` (CR-F018-01 to -07) | `4231607e18d6a18d33e55265250b0f09a4e379c0482d6e89d83709668667201d` |
| `…/threat-model.md` (D04) | `59cfc98b4483a39bcb247a2d6e601e42a55a508c38185b4d301d0dfad4f198d6` |
| `…/nfr-verification-plan.md` (D05) | `f6d912b48139bb9b384a214f7f9e8e731f7f9231cd9e4754563fe6082325033e` |
| `…/test-strategy.md` (D07) | `85775af11bcb8d1d3e0e07b019c55426e76d80588ab9de30ffe10afca4b73460` |
| `…/connector-impact.md` (D11) | `97bfc540a2c7296891be379e599b849c208cac22334ed1218c5338699b1d554f` |
| `…/privacy-assessment.md` (D12) | `37b50ef2066213b7b39a4cc30c6aa595be0fb6ef63ae97e1ecb85a8d2e71f7e6` |
| `…/cost-model.md` (D13) | `78ea5b839b779bec6bea9221194c19ea77b2717e974a4250893bab47a9bd0d65` |
| `…/ring-fencing-residency.md` (D14) | `9c06b45bbd6b842f90fe02a1ca5b871630240e87435c1d99e18a2df29cc6c80e` |
| `…/checklists/open-items.md` | `74582199b767ab56329748debf2ef9db0f2cd22b0fbfcd8000a54a41aaaeaa75` |
| `…/checklists/spec-changes.md` (none) | `1568506dca814090b72ff849d46228722ab9beca31bb364dc4e399c49271071b` |
| `docs/architecture/architecture.md` (proposed change: §16 only) | `17a2281662d07f00a17afe7c9a25171d9044966e9905d1f7cad7e88d14d78d2b` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **Save from Outlook** (Q1): one chosen item's reference; the backend reads that one item as the user and creates one
  capture item holding references and people only. The add-in is built only if DEC-F018-13 is approved.
- **Calendar matching** (Q2; ADR-F018-02; **not switched on**): the web app's session tick asks the backend to list the user's own ended
  meetings. The newest opt-in decision wins, and only under the access it was given. No background read, subscription or
  stored token.
- **Review and confirm** (§12.3 without AI, Q4): own items only; people matched at open; "Already recorded" by a hashed
  shared identity; confirm through F-016's write path in a change set of at most 60 writes, with follow-up sets for
  waiting references that do not fit.
- **Attachments** are stored through CON-05 after confirm. Only references are kept while a file waits.
- **Owner-only records**: the capture item and four new per-user tables.
- **Pack 2.13.0** with 36 capture cases and the answer key.
- **Seven change requests** on merged features. No new package, service, Graph scope, background job or cost.

## 3. Trace coverage

FR-001 to FR-045, NFR-001 to NFR-003 and SC-001 to SC-013 each map to a component and at least one test (TS-01 to TS-49)
(**Observed** by reading; the trace script runs after tasks).

Partial: FS-CAP-03 and NFR-PERF-07 (signed-in users only), FS-CAP-06 and FS-CAP-07 (AI parts are F-020's), FS-CAP-10
(own figures only), IT-09 (OI-07), FS-INT-05 (OI-11).

**Depends on your answers**:

| Without | Not delivered |
|---|---|
| A yes to DEC-F018-27 | Calendar matching: FR-006, FR-008, FR-009, FR-012, SC-002, Story 2, FS-CAP-02, FS-CAP-03, NFR-PERF-07; the capture rate shows no new figures. All built and tested, switched off |
| DEC-F018-05, while matching is off | Saving a meeting by hand: FR-038, Story 1 sc. 8 to 10 (with matching on, only sc. 8 is Partial) |
| DEC-F018-13 | FR-039, Story 1 sc. 11 and the Outlook action of FS-CAP-01 |

**Limit from the caps** (DEC-F018-15): people beyond 25 are not proposed or compared for "Already recorded" (against
FR-004 and FR-011). No file is capped.

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 018 --gate G2` | **passed** (Observed, this revision) |
| `check_gate.py --baseline` | **passed** (Observed, this revision) |
| Spectral lint of the contract (`npx --yes @stoplight/spectral-cli@6.17.1`, `.spectral.yaml`) | **not run**: permission refused. **The coordinator runs it** |
| Contract parse with `$ref`s | **not run** (a YAML parse was also refused permission). Text counts (Observed): 16 `operationId`; 25 `type: object` and 25 `additionalProperties: false`; 401, 403, 429 and 503 sixteen times each. TS-01 is the first task |
| Column and change-set arithmetic | **Inferred** (worked in data-model §2.1, §2.2, §9.2); TS-24 and TS-49 prove it |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review of revision 3 | not arranged by the agent (A1 rule 11) |

## 5. Decisions and open items

| ID | Recommendation | Interim if not decided | Owner | By |
|---|---|---|---|---|
| **DEC-F018-27** | Yes: label opt-in rows `hub-wide`, `general` (still owner-only, and outside the access log). **FR-041 and Story 3 sc. 17 are amended for the opt-in table if the security lead says yes.** Without these labels a user who moves scope and back would have their calendar read again | **C: calendar matching is not switched on.** Matching reads no calendar and writes no opt-in row | Security lead | G3 |
| Residual **R-08** (with DEC-F018-27) | Accept: an "on" stands after an access change the hub never sees, including the capture role lost and given back with the same scopes (feedback 1 B1 said any change means "off") | Matching off, so it cannot arise | Security lead | G3 |
| **OI-10** / DEC-F018-21 | Approve the owner-only rule (CR-F018-02 A, RS-21), the lapse of "on" when access changes (feedback: needs no new approval, listed for you), and user-owned Dataverse tables at User depth (departs from MS-17; residual R-07) | Built as recommended (narrows only) | Security lead | G3 |
| **OI-02** | Approve the app-registration change: Microsoft's Teams and Outlook clients may request hub tokens; no Graph scope (threat T-25) | Not changed | Security lead | G3 |
| **OI-09** / DEC-F018-05 | Approve `readChosenEvent`, with CR-F016-06 (OI-11) | Not built. While matching is off, **no meeting can be saved by hand** | Security lead; privacy and compliance owner | G3 |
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
library), -15 (25 people and 20 attachment entries on the item, 27 links; the one line for files not yet listed), -16
(open is a POST), -17 (rate range). Already decided by the coordinator: -18 and the rules of feedback 1 and 2.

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
| P-19 | What follows from owner-only. Its "unreadable opt-in is off" does not arise if DEC-F018-27 is yes | Product owner; security lead |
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

1. **DEC-F018-27**, yes or no — opt-in row labels, with residual R-08. Yes switches calendar matching on and amends
   FR-041 and Story 3 sc. 17 for the opt-in table. No leaves it off; any other design is a new change request.
2. **OI-02** — app registration for Teams and Outlook clients.
3. **OI-09** (DEC-F018-05) — read one chosen event without opt-in.
4. **OI-10** — owner-only rule, the opt-in lapse and the Dataverse settings.
5. **DEC-F018-13** — office.js.

DLG-001 does not delegate these, and the coordinator does not decide DEC-F018-27. Where one is left open, the interim in
§5 applies. Run the Spectral lint, then `/speckit.checklist`.

## Delegations

None in this revision. Revision 1 used two forks in role B04 (threat, privacy, ring-fencing, connector documents; test,
NFR, cost, quickstart and architecture documents), verified by the parent at the time.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/reviews/plan-review.md` | Pass 2 | `034cd4cd0a7b` |
| `specs/018-capture/review/plan-feedback-1.md` | Feedback 1 | `eaffec4fa441` |
| `specs/018-capture/review/plan-feedback-2.md` | Feedback 2 | `826f90c40d59` |
| `governance/approvals/018-capture/G2.yaml` | 2026-12-08 | `ac84a6d6ffd1` |
| `.specify/memory/constitution.md` | 1.5.0 | `78ee5719561f` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `prompts/apply-feedback.md`, `prompts/author-self-check.md` | Unversioned | as on this branch |

Waiting for human decision on G3.
