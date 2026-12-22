Needs input

# G02 conflict report (draft) — F-030 plan, two conflicts between the approved spec and merged features (A, B) and one between the spec and the plan's own caps (C)

Written by the plan agent (B04) on 2026-12-15. The plan does **not** choose. For each conflict it builds on the reading that F-006 and F-020 enforce today, which is also the more restrictive one, and names the person who decides. The decision is due **at G3**: approving G3 with these items open accepts the interim only. Each item is in `plan.md` "Decisions and waivers" (DEC-F030-03, DEC-F030-04).

## A. Who writes AI Suggestion log entries for briefing lines

| ID | Source | Text |
|---|---|---|
| F-030 FR-012 | `specs/030-one-click-briefing-pack/spec.md` (G2, `9d5442aed7e6`) | "Writing it MUST NOT give anyone a new right: it is written as the signed-in user under their create right, which needs the schema change of OI-11 for an Engager." |
| F-020 DEC-F020-02 / ADR-F020-05 | `specs/020-ai-capture-inbound/plan.md` (G3-approved, merged) | "Log writer: option 1 of ADR-F020-05 (service identity, one outcome update) with waiver WVR-F020-01 and four compensating controls" (decided by the security lead, 10 Dec 2026) |
| As built | `mocks/record-store/ai-suggestion-log-rule.ts:103-119`, `ai-suggestion-user-rule.ts` (**Observed**) | Rows are created only by the `ai-suggestion-log-writer` service identity, for `capture-item:<id>` or a role row `interaction:<id>`; a user token can never write the log |
| Constitution P6 | 1.6.0 | "System-owned records that a user must not be able to write, change or suppress (audit events, access-log entries and the security-event outbox) are written by a listed service identity with create-only rights." |

**Practical difference.**
- *As FR-012 reads*: a new user-token write path to `srih_aisuggestion` (reversing F-020's control); a schema change adding a responsible person (OI-11); and users able to write or suppress log rows directly in the store.
- *As F-020 built*: the BFF writes rows through the listed service identity, create only, after checking the user's create grant. The user gains no right, and no schema change is needed.

**Interim (plan):** F-020's writer, create only, briefing targets added (ADR-F030-04, CR-F030-04). If the owner chooses FR-012's reading, the plan changes ADR-F030-04 and CR-F030-04 and adds an ADR and a CR for OI-11's schema change before G4.

**Why the design cannot follow FR-012 (plan revise 1, coordinator ruling 8 under DLG-001).** The ruling was to make the design follow FR-012 and, if that cannot be done, to leave DEC-F030-03 open. It cannot be done by this plan, for three reasons:
1. **Order of authority (A4 rule 1).** The constitution outranks the approved spec. P6 says system-owned records a user must not be able to write, change or suppress are written by a listed create-only service identity. F-020's ADR-F020-05 (security lead, 10 Dec 2026) put `srih_aisuggestion` in that class. FR-012's user-token write reverses it.
2. **The merged control refuses it.** The records mock's RS-28a and the real-store control (F-020 T-SBX-03) refuse any `srih_aisuggestion` write by a user token, so a user-token design would fail those tests, and F-030 may not weaken a merged feature's control.
3. **It needs decisions this plan cannot make.** FR-012 itself says it needs OI-11's schema change (a responsible person on `srih_aisuggestion`) for an Engager. That is a schema change and a public interface change: an ADR, a G3 change request and a security-lead decision, and it changes F-020's control.

What the plan does keep of FR-012: one entry per action; the entry targets the subject record; it holds references and no AI text; it is attributed to the signed-in user (`user` column); it is written only after that user's create right is checked; it gives no one a new right. Only "who writes it" differs.

**Status: open, not accepted.** DEC-F030-03 and ADR-F030-04 are marked **Open** in `plan.md` (they are no longer shown as accepted or as a settled interim). The plan is built on the interim only so that work can proceed; nothing in the plan marks FR-012 met. If the owner decides for FR-012's reading, the cost is stated above and in "Interim (plan)".

**Owner:** security lead (owner of ADR-F020-05 and of P6's service-identity list) with the product owner (spec wording). Under WVR-001 one person holds both roles.

## B. The Engager's right to export a briefing pack

| ID | Source | Text |
|---|---|---|
| F-030 FR-033 | spec (G2) | "Rights by action MUST be those F-006 already enforces; this feature adds none. … *Export*: … For an Engager that is only records they are responsible for …" |
| F-030 Story 5 scenario 6(b); FR-030 | spec (G2) | "(b) an Engager with a Reviewed pack that draws only on records they are responsible for … gets the file"; "at least one subject an Engager test user may export" |
| F-033 CR-F033-02 E | `packages/access-model/role-rights.ts` engager row (**Observed**, merged) | `export: [on("business", "own-saved-view")]`: "No saved view exists until F-027, so none is allowed … every engager export is refused (the most restrictive interim; the security lead confirms it)." |

**Practical difference.**
- *FR-033's first sentence*: Engagers can never export a briefing today, so scenario 6(b) cannot pass.
- *FR-033's description*: an Engager may export packs drawn wholly on records they are responsible for. That would need F-006's Engager export grant changed back to `own` for briefing exports, which adds a right F-006 does not grant today and contradicts "this feature adds none".

**Interim (plan):** F-006 as enforced. The export door asks `decideAction(…, "export", …)` for every record drawn on, so an Engager is refused with the plain message and the refusal is logged. The answer key expects `refused` for the Engager-export subject. Story 5 scenario 6(b) is reported **not met**. If the owner restores "own records" for Engager exports, only F-006's grant (a CR on F-006 and F-033) and the key entry change.

**Owner:** security lead (confirms CR-F033-02 E) with the product owner.

**Product owner ruling, 15 Dec 2026 (plan feedback 2, item 6):** accepted as **not met in this feature**. It is a **known gap**: Story 5 scenario 6(b) is not built and not tested as a pass; the answer key keeps `refused`. The spec edit (restore "own records" for an Engager's briefing export, or reword FR-033 and scenario 6(b)) is raised at the **next spec change**. Nothing is built for it now. Status: **decided (known gap)**.

## C. Pack caps against "A very long pack" and FR-006

| ID | Source | Text |
|---|---|---|
| F-030 edge case "A very long pack" (`spec.md` line 238), Decision SF1-F030 | spec (G2) | "no stored-length limit applies; every line is shown and exported, and none is cut without saying so" |
| F-030 FR-006 | spec (G2) | each section holds "exactly what the table gives" |
| Plan caps (DEC-F030-17; `data-model.md` §3) | plan | at most 160 lines in the pack; per-section caps `relationship-history` 6, `key-contacts` 20, `current-issues` 15, `risks` 15, `approved-positions` 15, `open-commitments` 20, `recent-interactions` 45, `points-to-note` 24; at most 10 citations a line; at most 350 records in `drawnOn` |

**Practical difference.**
- *As the spec reads*: a person with 400 confirmed interactions sees every one, in the pack and in the file. Each section is the whole of what the FR-006 table gives.
- *As the plan builds it*: past a cap, lines are left out in a fixed order, `notShown` counts them, and the notice `pack-shortened` (`MSG-PACK-SHORTENED`) says so. This meets "none is cut without saying so" but **not** "no stored-length limit applies; every line is shown and exported" or "exactly what the table gives". A count line also cites only the newest 10 records.

**Why the plan has caps.** The seal is stateless and carries the ids of the records behind each line (ADR-F030-01). Its size grows with the line count, so an unbounded pack cannot be signed within the 61,000-character limit and the body limits of the routes (`data-model.md` §6).

**The caps are interim and the owner decides.** The plan does not mark the edge case met. Options:
1. **Accept the caps** and amend the edge case and FR-006 at the spec gate (the next spec change), so the spec says what the pack does at its limits.
2. **Choose another design** that meets the edge case as written: for example a server-side store of the pack (instead of a stateless seal), or a seal that carries a digest of the whole line set rather than an index per line. Either changes ADR-F030-01 and probably adds a store (a new dependency and a G3 change request).

**Test consequence.** If the caps are accepted, `BRF-LONG-01` (T-SEAL-03) expects the **cut** result: at most 160 lines, `notShown` on each cut section, `pack-shortened`. If the owner chooses option 2, `BRF-LONG-01` must instead expect every line shown and exported, and T-SEAL-03 is rewritten.

**Status: open, not accepted.** Recorded as DEC-F030-19 in `plan.md`. DEC-F030-17(c) depends on this choice. The seal arithmetic is not changed by this item.

**Owner:** product owner (spec wording) with the architect (ADR-F030-01).

## D. Closed by the product owner, 15 Dec 2026 (no conflict)

- **DEC-F030-13 (untagged PDF):** accepted for now. Word (.docx) is the accessible format; the PDF says it is not tagged. A tagged PDF is a follow-up **before G7**, not before G4.
- **OI-F030-03 (documents as briefing sources):** no. The spec stays as written; documents are not briefing sources in this feature. Closed.

## Related, no conflict

- F-018 merged with calendar reading **switched off** (DEC-F018-27, security lead). FR-002 "carried until F-018 merges" is met by building Story 2 behind F-018's switch, which reads no calendar while it is off (DEC-F030-06). This is a sequencing choice for the product owner to confirm at G3, not a conflict.
