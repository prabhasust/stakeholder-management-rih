# Research: Public Feeds and Consultation Portal Connectors (F-037)

**Stage**: plan, Phase 0. **Date**: 2026-12-08. **Spec**: `spec.md` (G2 approved, `a241ec10b892`).

**Labels**: **Source** (baseline or approved artefact, with ID), **Decision** (a person's), **Proposal** (this plan's; approving G3 confirms it), **Assumption**, **Observed** (checked in this checkout on 2026-12-08). Every choice here becomes a named decision `DEC-F037-nn` in `plan.md` "Decisions and waivers".

The spec has no `[NEEDS CLARIFICATION]` marker (**Observed**: `grep -c "NEEDS CLARIFICATION" spec.md` = 0). The unknowns below come from the Technical Context and from the code the feature extends.

---

## R-01 Where the two mocks run

**Decision (Proposal, DEC-F037-01, ADR-F037-01; plan feedback 1, B1 and B4)**: each mock has its own plain-HTTP listener on 127.0.0.1 (feeds 3448, portal 3449; no use of either port found, **Observed**), finds the run from the token with `findRunByCredential` as the records mock does, keeps its own per-run request log and status view, and implements the contract's fault behaviour itself. Run state, reset, fault setting and engine intake stay on F-002's run manager and mock-control.

**Rationale (Observed)**: mock-control's backend router accepts only a run's own credential (`isCredentialAccepted`), so no seeded user or test persona could reach a mounted mock. F-002's request log keeps no persona, path or status and only 100 entries; its status view has no counts or feed mode. The shared fault helper sends `Retry-After: 30`, a 502 for bad data and a doubled body, none of which this contract says.

**Alternatives considered**: (a) mount on the router and change it: touches F-008's mocks; (b) F-002's generic operation route: cannot copy the SIM paths (SIM-MCK-01, SIM-CON-03).

## R-02 The service identity of each connector in simulated mode

**Decision (Proposal, DEC-F037-02, ADR-F037-02)**: two fixed personas are added to F-002's fixed persona list (`mocks/shared/persona.ts`): `MOCK-FEEDS-SERVICE-PERSONA` (CON-15) and `MOCK-PORTAL-SERVICE-PERSONA` (CON-16). The start command creates the feeds run for `MOCK-FEEDS-SERVICE-PERSONA` on seed `sys-013`, and the portal run for `MOCK-PORTAL-SERVICE-PERSONA` on seed `sys-023`. The connector's credential is issued on that run with `issueFixedPersonaCredential`. A seeded hub user who lodges by hand gets a credential on the portal run from `MockRunManager.issueCredential` (**Observed**: it exists and accepts seeded users only). This is an additive change to F-002's file: CR-F037-01.

**Rationale**: SIM 3.2 row "CON-15, CON-16 Public sources" says these connectors act as the service (FR-009). F-005 and F-006 already added service personas to the same list (`MOCK-RECORDS-SERVICE-PERSONA`, **Observed**), so this is the established way. One persona per connector keeps least privilege: the feeds identity cannot read the portal and the reverse (FR-023).

**Alternatives considered**: (a) reuse `MOCK-BACKGROUND-SERVICE-PERSONA`: one identity for all jobs, broader than needed (NFR-SEC-A11); (b) the identity mock's client-credentials flow: it serves only CON-01 at the evo-sim tenant (**Observed**, `mocks/identity/oidc-routes.ts` `redeemClientCredentials`), and widening it changes F-004.

## R-03 How the read position loses nothing and returns nothing twice

**Decision (Proposal, DEC-F037-03, ADR-F037-03)**: the read position is a value the connector returns and the caller hands back: `ReadPosition { feed, since, seenAtSince[] }`. The mock reads are inclusive (`changedAt >= changedSince`; `publishedAt >= since`), sorted by time then item identifier, and return at most `limit` items (default and maximum 200) with `hasMore`. The connector removes the items listed in `seenAtSince` (items already returned whose time equals `since`), then sets the next position to the time of the last item returned and the identifiers returned at that time (keeping the old ones when the time has not moved). A failed read returns no position, so the caller keeps the old one (FR-013). A page that cannot advance (every element rejected, or `hasMore` with nothing new, as 200 or more items at one instant give) is `bad_data` `no_progress`.

**Rationale**: an exclusive "since" loses an item that arrives later with the same time as the last one read. An inclusive "since" with the identifiers at that boundary loses none and repeats none (SIM-CON-05, NFR-INT-03), with no state in the connector (FR-013, CF-04). Paging with `hasMore` keeps a reply bounded if a real feed is large.

**Alternatives considered**: (a) an opaque cursor issued by the mock: a real public source will not issue our cursor, so the connector could not keep its rule on a real source; (b) exclusive time only: loses same-time items; (c) no paging: one reply could be unbounded.

## R-04 What the directory feed holds

**Decision (Proposal, DEC-F037-04)**: the directory feed is a list of **directory changes**. Each change carries the entry as it stands after the change. Every government person in the cast has at least one change, their `new_arrival` at the date they joined the directory, so the person's **current directory entry** is their latest change. The change kinds are `role_change`, `move`, `departure`, `acting_start`, `acting_end` and `new_arrival` (FR-001's list, one spelling in plan, data model and contracts). A departure carries an empty position title (spec edge case: returned as is).

**Rationale**: SIM 5.4 offers one people read, "changed since". FR-024 asks both for "a current directory entry for every government person in the pack's cast" and for at least one of each change. One record kind gives both, and a read from before the oldest arrival returns the whole directory. The minimum "one new arrival" is a separate, recent arrival (T−20 days), so a read from T−42 days returns it and not the established staff.

**Alternatives considered**: (a) two kinds, entries and changes: two answer-key shapes, and a current entry not readable through any SIM interface; (b) a `listed` change kind: a kind the spec does not name.

## R-05 The two SIM 5.4 fault modes (person not in the hub; contradiction)

**Decision (Proposal, DEC-F037-05)**: they are a mock-own setting, not F-002 fault modes. `PUT /directory/feed-mode` with `mode` `normal`, `person_not_in_hub` or `contradicts_confirmed_record` (default `normal`). Each mode adds its one seeded change to the people read while it is on. Only a `MOCK-TEST-PERSONA` credential on the run may set it; the reading service identity gets 403. The route is never faulted, like F-008's test controls (**Observed**, `mocks/sys-012-privileged-access/routes.ts` header).

- `person_not_in_hub`: a change for a pack government person who is not among the people seeded into the records mock (SYS-006).
- `contradicts_confirmed_record`: a `role_change` for a government person whom the records seed holds as verified (`srih_verified: true`) with a date offset in the last 7 days before T, with a different position title.

**Rationale**: F-002's `FaultMode` is a fixed list of six values (**Observed**, `mocks/shared/fault-modes.ts`) and its mock-control contract names them; adding two there changes a shared contract for one mock. A test-persona-only setting keeps the service identity read-only.

**Observed for the build**: the records seed holds 45 people with a `gov-sim.example` address (`jq` on `data/synthetic/generated/pack.json`), and the cast plan holds 40 government people. T002 lists which government pack people are not routed to SYS-006. **Proposal (DEC-F037-05)**: if none is, the generator adds one government person to the Local cast plan, from the screened name pool and through the existing name screening, routed to SYS-013 only. That cast change is reviewed with the version-only identity review the pack bump needs anyway (R-10).

## R-06 Open consultations, policy items and the B4 consultation

**Decision (Proposal, DEC-F037-06)**:

- `GET /policy/consultations?status=open` accepts only `status=open` (any other value: 400, `bad_data`). Open means `closesAt` is after the simulated now; equal is not open (spec edge case).
- A consultation is one pack item of kind `consultation`. It appears in the policy-items read from its `opensAt`, as a `PolicyItem` with `itemKind: "consultation"` and the **same `itemId`** (Assumption A-07, confirmed at G2). It has one answer-key record naming both reads.
- A policy item is a pack item of kind `policy-item` (the new kind of spec feedback 1 item 7) with `itemKind: "policy_item"` in the read.
- A re-published consultation keeps its `itemId` and carries the new `closesAt` (spec edge case, Proposal P-05).
- The paper is a `ConsultationPaperReference` (`link`, `title`, `fileType: "application/pdf"`, `publishedAt`). No file body is served (P-06).
- B4: `opensAt` offset −243 days (T−8 months, 8 × 30.4375 days rounded; **Proposal**, test lead), `closesAt` offset +21 days. Policy items at −60 and −20 days around the T−42 days split (P-01). A closed consultation opens at −120 and closes at −30 days.

**Rationale**: FR-003, FR-024, SYN 6 beat B4, SYN 12.1 row 14 and spec feedback 1 item 5. Day offsets are what the seed rebasing uses (`dateOffsetDays`, **Observed** on every pack item).

**Alternatives considered**: a calendar-month rebasing rule. **Not chosen**: the existing rules work in days, and adding a month rule changes F-003's rebasing for one item.

## R-07 Submissions and lodging at the portal mock

**Decision (Proposal, DEC-F037-07)**:

- `POST /gov/submissions` accepts a lodging from a seeded hub user's credential on the portal run. The engine intake (`user.action`, action `lodge-submission`) accepts a simulation-cast person only through the mapping of the portal mock specification. Any other persona, the CON-16 service identity included, is refused with 403 `hub_identity_lodging_refused` and logged (FR-006, IT-127).
- A lodging gets a new `receiptId` (`RCPT-` plus 8 upper-case hex characters of a SHA-256 of the run id and the lodging number), `lodgedAt` = the simulated now, and status `received`. The same `Idempotency-Key` keeps one receipt.
- `GET /gov/submissions/{receiptId}` returns the `SubmissionReceipt`: `receiptId`, `lodgedAt`, `status`, `consultationItemId`, `consultationTitle`. It does not return the submission's text (data minimisation; SIM 5.5 says it "returns a receipt and status").
- Lodging at a closed consultation is recorded as `received` (spec edge case).
- Statuses: `received`, `under_review`, `closed` (P-07). The seed holds submissions in at least two of them.

## R-08 Connector limits and failure handling

**Decision (Proposal, DEC-F037-08)**, the same numbers for CON-15 and CON-16, held in `connectors/public-sources/limits.ts` and stated in both connector specifications:

| Limit | Value | Why |
|---|---|---|
| Time limit per try | 5,000 ms | Below the 10-second slow mode (SIM-MCK-05), so slow mode gives `timeout` (US6-4) |
| Retries | 2 (3 tries) | CF-10; the same count as CON-12 to CON-14 |
| Waits | 1,000 ms, then 2,000 ms, jitter ±20 % (`backOffMilliseconds: 500`) | CF-10; `calculateRetryDelay` returns base × 2^attempt (**Observed**, `connectors/shared/retry.ts`) |
| Whole-call budget | 45,000 ms (`timeoutMilliseconds`) | Covers 3 tries and both waits (at most 18,600 ms) and one honoured 30,000 ms `Retry-After` |
| Longest `Retry-After` honoured | 30,000 ms; a longer one ends the read with `throttled` and the wait. The helper has no such option (**Observed**), so the connector's `isEligible` answers no for that call; `throttledWhenRetryAfterExceedsBudget` covers a wait that no longer fits | A read is never held longer than its budget (FR-017) |
| Circuit breaker | opens after 3 failed reads in a row, for 30,000 ms | SIM-CON-05; `connectors/shared/circuit-breaker.ts` |
| Request limiter | 10 requests per second per connector, test-only value | A-05; SYS-013 and SYS-023 have no limit in the Catalogue; headroom moves to F-036 |
| Page size | 200 items | R-03 |
| Reply size ceiling | 1 MiB | A reply above it is `bad_data` without parsing (threat D-02) |

## R-09 Approved source list, mode and location settings

**Decision (Proposal, DEC-F037-09)**: one settings file per environment, `infra/profiles/proposed/public-sources.simulation.json`, read by one reader `connectors/public-sources/settings.ts`, beside F-008's simulation settings in the same folder (**Observed**). It holds, per connector: `mode` (`simulated` or `live`), and `approvedSources[]` with `sourceId`, `baseAddress` and `processingLocation`. Every read names a `sourceId`; a source not on the list is refused with `not_allowed` before any call (FR-008). The simulation file lists `SYS-013-feeds-mock` for CON-15 and `SYS-023-portal-mock` for CON-16 only.

- `sandbox` is refused by the connector with the reason "no sandbox exists for this backend (SIM-SBX-03)"; `live` is refused by F-002's `selectConnectorMode` in the developer and simulation environments (**Observed**, `connectors/shared/mode.ts`) (FR-014).
- A source is enabled only when `processingLocation` is exactly `Australia` (FR-018); `filterDataClassFields` needs that exact value too (**Observed**). Any description goes in `locationDescription`.
- A `baseAddress` must be `https://`, except `http://127.0.0.1` in simulated mode, because the two mocks listen on plain HTTP on loopback. `settings.ts` parses the URL, checks the host and refuses user information; a text pattern alone would accept `http://127.0.0.1:80@other.example/`.
- The address is a setting, so changing it needs no change to the package (FR-014, IT-41).

## R-10 Pack version and re-derivation

**Observed**: the pack is `2.10.0` on this branch (`data/synthetic/config/pack.json`), which is `main` (`git merge-base --is-ancestor main HEAD`). The spec's "2.5.0" was the version when the spec was written; US4-14 says "the minor increase of the version on the base branch when the plan starts".

**Decision (Proposal, DEC-F037-10)**: F-037 takes **2.11.0**. T002 re-reads the base branch version at the start of implement and takes its minor increase if another feature has merged a bump first (the F-007 rule, DEC-F007-02). Every seed in `data/synthetic/seeds/` is re-derived by `npm run generate` in the same change.

**Observed consequence**: `sys-001.json` carries a `generationId`, and `mocks/shared/seed-review-check.ts` refuses it unless a person's review record names its exact hash. Each earlier pack bump needed a person to write a version-only review (`GEN-014`, `GEN-015`, `GEN-016`, `GEN-009-R4` to `R6`; **Observed** in `git log -- data/synthetic/directory/generation-log.json`). F-037's bump needs `GEN-017` and `GEN-009-R7`, written by a person under `governance/approvals/004-sign-in-with-entra/` and `governance/approvals/009-joiners-movers-and-leavers/` (human-owned). Named as DEC-F037-11, owner product owner, due before G5.

## R-11 Scenario-engine intake and samples

**Observed**: F-043 already routes `directory.change` and `policy.publish` to `SYS-013`, and `user.action` `lodge-submission` to `SYS-023`, in the local profile (`mocks/scenario-engine/event-catalogue.ts`). The three F-043 samples exist (`tests/scenarios/samples/directory-change.yaml`, `policy-publish.yaml`, `user-action.yaml`) and name `PACK-ITEM-020` to `PACK-ITEM-024`. Those items are in `data/synthetic/generated/simulation/simulation-cast.json`, which the engine loads beside `pack.json` (**Observed**, `scenario-validator.ts` `loadScenarioContext`). They hold placeholder content with none of the fields a feed or portal item needs. A scenario's people must be simulation-cast people (**Observed**); `official.004@gov-sim.example` and `sim.engager01@evo-sim.example` are not pack directory people or seeded hub users.

**Decision (Proposal, DEC-F037-12; plan feedback 1, B3)**: each mock registers its intake on the environment's registry (F-043 Clarification Q2) and accepts cast people only through an explicit mapping in its specification. A directory step whose `person` and item person differ is refused. The three samples are changed to name F-037 pack items, `user-action.yaml` loses its "target not present" comment, and `tests/integration/government-side.test.ts` is updated with them (CR-F037-03). The `policy.publish` sample opens a consultation with `closes_at` during the run (US4-16, showcase step 14).

**Item identifiers (decided, plan feedback 2, B5)**. **Observed**: a step's `item`, the engine event item, the engine receipt and the run log accept only `^PACK-ITEM-[0-9]{3,6}$` (`specs/043-scenario-engine-and-simulation/contracts/`). So the four new kinds take `PACK-ITEM-7nnnnn`, a range the simulation cast (`001` to `031`) does not use (data-model §2). Rejected: widening those contracts to a second prefix, a public interface change to merged F-043.

**Reaching the connector (DEC-F037-19, ADR-F037-05; B2)**: the engine makes its own runs and state is per run (**Observed**, `run-controller.ts`), so the engine issues the connector's service identity a credential on its run.

## R-12 Ring-fence probe

**Source**: constitution P10: "a door that returns records is also run by the access probe".

**Decision (Proposal, DEC-F037-13)**: four public-source sub-doors under F-043's `connector-endpoints` door, following F-017's Outlook sub-doors (**Observed**, `mocks/ring-fence-probe/door-registry.ts` lines 316 onward): `feeds-directory`, `feeds-policy`, `feeds-consultations`, `portal-submission`. Each is tried as its reading service identity (must reach a seeded item) and as the retail-side probe service identity `MOCK-RETAIL-PROBE-SERVICE` and one seeded hub user (must be refused). `npm run probe` runs them. Additive change to F-043's file: CR-F037-02.

## R-13 Answer key

**Decision (Proposal, DEC-F037-14)**: the entries use F-008's `ConnectorAnswerKeyEntry` shape (`itemId`, `seededBackends`, `expectedConnectorResults[] {test, expected}`; **Observed** in `data/synthetic/pack-additions-types.ts` and `connector-answer-key.ts`). A new module `data/synthetic/public-sources-answer-key.ts` builds them. The answer-key record of each new item is written before the item (SYN-KEY-01): the generator builds the entry list first, then the items from it. Neither mock imports `data/synthetic/answer-key/` (dependency-cruiser rule, T-KEY-03).

## R-14 Content

**Source**: Decision Q5, FR-027. Every title, question, paper title and submission text comes from fixed templates in `data/synthetic/content/` with pack organisations and the screened cast. No AI writes any content. **Proposal (DEC-F037-15)**: the templates are a new file `data/synthetic/content/public-sources-templates.json`, each carrying "SIMULATED DATA" (and "SIMULATED DATA – NOT A REAL COMMUNICATION" for the paper footer and the submission text).

## Technology choices: best practice checked

No new technology. TypeScript 5.9.3 on Node.js 24.18.0, `node:http`/`node:https`, Vitest 4.0.15, `yaml` 2.8.0, `ajv` 8.17.1 (**Observed** in `package.json`). Contract validation of replies uses `connectors/shared/openapi-contract.ts` (F-002). **No package is added.**

## Sources used

See `plan.md` "Sources used" (one table for the plan set).
