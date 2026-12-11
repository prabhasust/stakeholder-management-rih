# Threat model (D04): Role lens (F-015)

**Status**: draft for the security lead's review at G3. **Method**: STRIDE per element, LINDDUN for the new data flows,
plus the AI and connector cases. **Scope**: the lens on LS-01 to LS-08, the three new doors, the changes to F-016's save
and confirm, RS-31 and the second hidden-links answer, the session mark, the pack. Test ids are in `test-strategy.md`.

## Elements and trust boundaries

| Id | Element | Boundary |
|---|---|---|
| E1 | Lens parameters (`internalRole`, `externalRole`, `lens`) | B1 browser → backend |
| E2 | `lens-match.ts` and the filtered lists, counts and empty states | backend, reads as the user over B2 |
| E3 | `getRoleLensChoices` | B1, B2 |
| E4 | `listRoleSuggestions` and the form rows | B1, B2 |
| E5 | `updateInteraction` suggestion inputs and outcome writes | B1, B2 |
| E6 | `confirmInteraction` with `HasHiddenLinksWithoutRole` | B2 (store answers yes or no) |
| E7 | `srih_aisuggestion` with RS-31 (store and mock) | store; every reader |
| E8 | Session mark `srih.roleLens` | browser storage |
| E9 | Lens coverage check | CI |

## STRIDE

| # | Element | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| T-01 | E1 | Tampering: a role of the other side, a made-up id or extra parameters to probe the role table | uuid format; side check; unknown → `not_on_list`; unknown parameter 400 (RDC) | TS-02: each bad input gives 400 naming the parameter and no data / any 200 |
| T-02 | E2 | Information disclosure: the difference between filtered and unfiltered lists or counts reveals a hidden link | links read as the user only; I-LENS-1 over visible links; counts after the filter | TS-03, TS-08, TS-18: for RL-HIDDEN-ONLY-LINK the record is absent with the role chosen and present under All contexts, and no count differs by a hidden link / any count or record that only a hidden link explains |
| T-03 | E2 | Information disclosure: a Retail-facing canary reaches a Network user through a lens result | store row security as the user; canary sweep with each role | TS-18: 0 canaries outside their scope with any role chosen / any canary seen |
| T-04 | E2 | Elevation: the lens used to open a record the user may not open | lens is only an extra condition on list doors; record reads by id ignore it | TS-08: direct links open or 404 exactly as without the lens / any difference |
| T-05 | E2, E3 | Denial of service: a common role makes each filtered list read thousands of links | 5,000 links per role ceiling, `complete`/`lensComplete` false beyond; per-address rate limit (429) | TS-24: call counts within budget; TS-06: incomplete flag set at the ceiling / unbounded reads |
| T-06 | E3 | Information disclosure: a retired role offered only because a hidden link holds it | retired roles checked by a link read as the user; a role the caller already chose is returned by its name only, with nothing about who holds it | TS-07: retired role held only by a hidden link and not chosen is not offered / offered |
| T-07 | E4 | Information disclosure: a suggestion names a person the owner may not open | S2 read as the user + RS-31 in the store | TS-09, TS-16: no row, name or count for RL-CAPTURE-LINKED-HIDDEN's person F / any |
| T-08 | E4 | Information disclosure: another user reads a draft's suggestions | S1 draft owner only; RS-31 hides rows of another user's draft | TS-09: 404 for non-owner / anything else |
| T-09 | E5 | Spoofing / tampering: the body claims "AI confirmed", or names another draft's suggestion id | role source derived by the backend; ids checked against shown suggestions of this draft | TS-10: `ai-confirmed` only for a kept shown suggestion with the same role; foreign id, a different person, one id on two rows, an id both kept and rejected → each `suggestion_not_shown` / any other result |
| T-10 | E5 | Tampering: the link is saved but the outcome is not (or the reverse) | the links are one change set as the user (all or none); the outcomes follow through the log writer (RS-28a: a user token never writes the log, DEC-F015-COORD-02), all or none; if they fail after the links are saved the answer is `outcome_unknown` and the same key sent again sets them (`lostOutcomesOf`) | TS-10 fault mid change set: no link and entry still pending; reply lost after the links: the same key again leaves one set of links and every entry decided / a link with its entry pending after the retry, or a link made twice |
| T-11 | E5 | Repudiation: who accepted a suggestion cannot be shown, or is rewritten later | `user` and `time` set by the backend in the save; RS-31 refuses a change to a recorded outcome; the change is in F-006's access log | TS-10, TS-15: entry holds the signed-in hub user and the time of the save; log entry exists; a second change is refused / missing or changed |
| T-12 | E6 | Information disclosure: the refusal reveals hidden people | one fixed sentence; yes or no only from the store; no names, counts or ids | TS-11: refusal body equals the sentence and holds no name or count of RL-DRAFT-HIDDEN-ROLELESS's hidden person / any extra |
| T-13 | E6 | Elevation: a service identity reads every link | none used; the question runs as the signed-in user (ADR-F016-09 conditions) | TS-15: the mock logs the caller as the user / service persona |
| T-14 | E7 | Mock passes, real store leaks (RS-31 not enforced by Dataverse) | security lead reviews the real rule before build (DEC-F015-03); sandbox test by a person; mock result never recorded as proof | G5 pack shows RS-31 as "early warning only" until the sandbox result exists / reported as proved |
| T-15 | E8 | Information disclosure on a shared computer: the next person sees the last role chosen | session-only; cleared at sign-out; holds only role ids | TS-19: after sign-out the mark is absent / present |
| T-16 | E9 | A later list ships without the lens | every read door needs a marker; the check fails on a door with none and on a page without `role-lens` | TS-14 self-test: fixture door with no marker and fixture page without the lens fail / either passes |
| T-17 | E7 | Information disclosure: a later scope or sensitivity change of the person or the interaction leaves a suggestion naming the person to more people than may open them | the scope-change action re-sets by RS-31 every suggestion whose target or suggested person moves (mock and real store, DEC-F015-03) | TS-27: after each move, a user who may not open the person gets no row / any row |
| T-18 | E5 | Denial of service: a captured draft with many suggestions can never be saved | shown suggestions capped so one full save fits 60 writes | TS-10: 25 pending rows, a full save succeeds / refused as too many changes |
| T-19 | E7 | Tampering: a suggestion created with no person, or re-pointed, takes the wider access of the target alone | RS-31 refuses a role suggestion with no person and a later change of person or target | TS-15: each write is 400 `SRIH:RS-31` / accepted |

**AI cases**: no model runs in F-015. Risks handled here: (A1) a suggestion saved without a person's decision — refused
by `suggestion_not_decided`, no auto mode (decision 1); (A2) over-reliance — the "AI suggested" mark with icon and words
until the user confirms (NFR-AI-06); (A3) a suggestion shown while AI is switched off — S4 hides it (TS-09). Prompt
injection and the model's sources are F-020's.

**Connector cases**: CON-08 fault modes (down, slow 10 s, 429, bad data, duplicate) on every new or changed operation
give the plain busy message, keep the lens choice and lose no change (TS-17, TS-26). No new connector, credential or
Graph scope.

## LINDDUN (new and changed data flows)

| Flow | Threat | Control | Test: pass / fail |
|---|---|---|---|
| Suggested person + role → form (E4) | Identifiability / disclosure of a person to a reader not cleared for them | S2 + RS-31 | TS-16 / any row for a not-openable person |
| Outcome (`user`, `time`) on the entry (E5) | Non-repudiation of a staff member's decision (intended record, NFR-DAT-01) | stored as general-personal; read only with the interaction and person | TS-16: a reader who may not open the person gets no entry, so no actor either |
| Role-filtered lists (E2) | Linkability: listing records by "someone was Regulator" profiles a person's roles | only links the user may already open; no new data; D12 decides if REG-004 profiling applies | `privacy-assessment.md`; TS-08 |
| Missing-role refusal with a hidden link (E6) | Detectability: the owner learns a hidden link without a role exists | required by FR-012; one bit, no name or count | TS-11 |
| Stakeholder unaware an AI inferred their role | Unawareness | suggestion never saved without a person; F-020 owns the notice (OI-F015-06) | TS-10 |
| Session mark (E8) | Data minimisation | role ids only, session only | TS-19 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `specs/016-interaction-history/architecture/ADR-F016-09-hidden-links-asked-of-the-store.md` on `b97e7df` | accepted with conditions | `516ac85d50a0` |
