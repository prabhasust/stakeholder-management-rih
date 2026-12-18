<!-- id: D13 | version: 2.4.0 | owner: cost-owner | stage: plan | status: draft -->
# Cost model (D13): F-045 Policy and consultation watch

**Status**: Draft for the cost owner (`cost-owner` in `governance/standards/licence-consumption-register.yaml`). Agents do
not decide accounting treatment (P14) and estimate no price (FO-03). A quantity that no approved source gives is left
open and listed in section 5; it is never invented.

## 1. Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Engineering effort only (pair time and coding-agent use, LIC-012); nothing purchased | 0 further | 0 further | Effort only |
| Run | **0** in this build: simulated mode on developer machines and the existing CI runner; no sandbox exists for SYS-013 or SYS-023 (SIM-SBX-03) | 0 added in this build | Quantities on existing lines LIC-003 and LIC-002 at a client; **open** (section 5) | 0 added in this build; client quantities open |
| Total | Effort only | 0 added | 0 added in this build | Effort only |

New licence types needed: **None**.

**Why the run cost is zero in this build** (a zero stated with its reason): F-045 provisions nothing. It adds screens,
backend doors, one background job on F-012's existing background service, five record-store tables that exist only in
the records mock until the real Dataverse solution is built (DEC-F005-02, `data-model.md` §1), a settings file and a
generator extension. Baseline decision 2: simulated only; no connector is live. The public sources are the two F-037
mocks on loopback; no paid public source is read (OI-F045-SRC).

## 2. Cost lines

| # | Item | Register ID | Quantity (source) | Unit cost | Proposed class | Core or client |
|---|---|---|---|---|---|---|
| 1 | Coding-agent and model use for building F-045 | LIC-012 | Per session (FO-17); quantity open (section 5) | From register | build | Core |
| 2 | CI minutes for the added suites (unit, contract, integration, security, end-to-end, pictures) | Existing runner | Within the current allowance (**Assumption**, section 5) | — | build | Core |
| 3 | Dataverse storage: watch items | LIC-003 | **Open**: NFR 3.1 and SIM 6.4 give no figure for policy items or consultations | From register | run | Client |
| 4 | Dataverse storage: watch links, remembered rejections, recorded receipts, read position, settings | LIC-003 | **Open**: no baseline figure; bounded by watch items × linked records (section 5) | From register | run | Client |
| 5 | Access-log rows (FR-014: stored item, accept, reject, link, unlink, receipt recorded, receipt status stored, source refusal) | LIC-003 | **Open**; sized with F-006's access-log line and the Dataverse solution feature (DEC-F005-02) | From register | run | Client |
| 6 | Dataverse request allowance: suggestions are worked out per viewer on open (two store reads per open, `nfr-verification-plan.md` budgets) and the watch read once a day | LIC-002 | No new user type; extra requests count against users' allowance and the service identity's; whether the allowance holds is a question (section 5) | From register | run | Client |
| 7 | Compute for the new doors and the watch job on F-011 hosting | LIC-007 | **Zero increase**: runs in the existing backend-for-frontend and background service (`plan.md` Processing location) | 0 here | run | Client |
| 8 | Public source usage tier | LIC-010 | **Zero in this build**: only the two F-037 mocks may be listed (FR-013); a real source is costed when the client approves one (OI-F045-SRC) | 0 | — | Client |
| 9 | AI usage at run or build time | None | **Zero**: suggestions are a fixed rule (Q2); pack additions are scripted from templates (FR-020); WVR-002 not used | 0 | — | — |
| 10 | New npm package or service | None | **Zero**: no dependency added (`package.json` unchanged) | 0 | — | — |

Reused licences by ID: LIC-002, LIC-003, LIC-007, LIC-012.

## 3. Options compared

| Option | Three-year cost | Other differences | Chosen? Why |
|---|---|---|---|
| Suggestions worked out per viewer on open (ADR-F045-02) | Requests on LIC-002 per open; no storage of suggestions | Meets spec feedback 1 ruling 1 and NFR-SEC-A11 | Yes: required by the spec |
| Suggestions stored by a no-user job | Fewer reads per open; more storage | Forbidden by FR-006 and NFR-SEC-A11 | No: does not meet the requirement |
| Receipt status refreshed for every watch-list row on open | More CON-16 calls per list open | Spec review "worth fixing" point 2 | No: refreshed only on the consultation page and for at most 10 CON-16 calls per list request (DEC-F045-07) |

## 4. Guardrails the estimate relies on

| Guardrail | Value | Source |
|---|---|---|
| Environment budget and alerts | Not applicable: no environment created | FO-09 |
| AI cap and alerts | Not applicable: no AI | NFR-AI-09 |
| Capacity alerts | Not applicable until the real tables exist; then NFR-CAP-02 applies to lines 3 to 5 | NFR-CAP-02 |
| Watch read frequency | Once a day by default (Q5 Proposal); setting `policyWatch.readIntervalDays`, 1 to 7 days (DEC-F045-06) | `data-model.md` §6 |

## 5. Questions for the cost owner

1. Quantities of watch items, links and rejections per year at a client (lines 3 and 4): no baseline figure exists.
2. Whether per-viewer suggestion reads fit the users' Dataverse request allowance (line 6), using the per-door budgets in
   `nfr-verification-plan.md`.
3. CI allowance and coding-agent quantity (lines 1 and 2).

**Cost owner**: `cost-owner`. **Rollback cost**: zero; reverting the merge removes code, mock tables and seeds only
(`plan.md` "Cost, run and support impact").

## Sources used

See `plan.md` "Sources used".
