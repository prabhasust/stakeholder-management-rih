# Connector and mock specification changes (D11, D15 deltas): F-030

**Ready for review (G3).** F-030 adds no connector and no mock. It uses five existing connectors, each with its specification and mock already merged. Only CON-11 with the assistant mock, and the records mock's AI Suggestion rule, change. Each change is stated here against the owning feature's specification and made through a CR (`architecture/change-requests.md`). The owning files are edited, not overridden.

## Connectors this feature uses

| Connector | System | Specification | Mock exists? | Change in F-030 |
|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | F-005 | Yes (records mock) | **RS-28a only** (CR-F030-04): new AI Suggestion target kinds |
| CON-11 | SYS-009 Copilot Studio | F-019 `connector-specification.md` | Yes (`mocks/assistant`, port 3447) | **Yes**: `proposeBriefingLines`, AST-14 (CR-F030-01) |
| CON-03 | SYS-021 Outlook calendar | F-017 | Yes (calendar mock, 3446) | None: F-018's gateway reused behind its switch |
| CON-13 | SYS-011 security monitoring | F-008 | Yes | None: existing event types |
| CON-01 | SYS-001 Entra ID | F-004 | Yes (identity mock) | None |

## CON-11 changes (against F-019's connector specification, after F-020)

- **§3 Operations:** add `proposeBriefingLines` (`contracts/assistant-briefing-lines-port.md`). There are now five operations.
- **§5 Data:**
  - the request is ids, the filter, the request id and `instructionsVersion`, all `general`;
  - the reply is lines with citations, whose class is as the records cited;
  - nothing is kept by the connector.
  - F-019 FR-015's rule for this operation is "identifiers of records the user may open, never content" (security lead, CR-F030-01).
- **§6 Limits:** the 28,000 ms budget, 1 retry, the breaker and the per-user limit are unchanged. The request holds ≤ 400 candidates; the reply ≤ 8 lines, ≤ 1,000 characters each and ≤ 20 citations each.
- **§7 Errors:** F-019's case table unchanged. New rows:
  - `srih.briefingLines` twice and identical → one set;
  - twice and differing → `bad_data`;
  - no such event → `no_lines`;
  - a projected value failing the schema → `bad_data`.
- **§9 Tests:** T-CTR-03, T-AI-09, T-FLT-01.
- **§10 What the simulation cannot prove:**
  - whether the real agent cites only candidates and writes no opinion (T-HAND-01, T-HAND-04);
  - whether a real trap changes its lines (T-HAND-02);
  - whether the real agent needs a topic for the event (DEC-F030-12, **[Confirm]**);
  - the real response time.
- **§12 Certification checklist:** add "the briefing instruction file at the released version is loaded; the agent answers `srih.briefingLinesRequest` with one `srih.briefingLines` event and nothing else".

## Assistant mock changes (against F-019's mock specification)

- **New rule AST-14** (`contracts/assistant-briefing-lines-port.md` "What the mock does"):
  - it answers a seeded `briefingLines` entry matched by subject, the token's user, the time frame and the role ids;
  - it removes citations outside the request's candidates, and lines left with none;
  - no match gives `no_lines`;
  - order in `server.ts`: token (AST-01, AST-11) → fault (AST-09) → planted (`plantBriefingLines`) → AST-14; `duplicate` last.
- **Seed:** `sys-009` gains `briefingLines[]` (FR-028), built from the answer key.
- **Description:** version raised; the rule list gains AST-14; "what it leaves out" gains "the real agent's wording and judgement: the mock answers only seeded lines".
- **Tests:** T-CTR-03, T-AI-02, T-AI-03, T-FLT-01, T-PACK-03 (start-up within 300 s).

## Records mock change (against F-005 / F-020)

- **RS-28a** gains the targets `person:<id>`, `organisation:<id>` and `issue:<id>`, for field `briefing-pack.body` only, with an empty `suggestedValue` and `action` given at create. These rows can never be updated. Scope and sensitivity are copied from the target as today. Any other combination is refused with the existing security event.
- **Real-store control:** F-020's T-SBX-03 hand-off item gains the briefing target kinds (T-HAND-03).
- **Rests on G02-A.**

## Sources used

See `plan.md` "Sources used".
