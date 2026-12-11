# CR-F015-04 — Access probe, ring-fencing surfaces, session marks and the design system

**Status**: Built at the implement stage (11 Dec 2026); was Proposed for G3; additive. The probe ran with the seven lens doors and every attempt was refused. **Owners of the changed artefacts**: F-043 (door registry), F-006 (ring-fencing
surface list and canary sweep), F-050/F-051 (`browser-marks.ts`, `design/design-system.md`), F-013 (served contracts).

| Part | Artefact | Change | For |
|---|---|---|---|
| A | `mocks/ring-fence-probe/door-registry.ts` | Three read door ids: `getRoleLensChoices`, `listLinkedRecords`, `listRoleSuggestions`; and the lens variants of `getTimeline`, `listRemovedInteractions`, `listRecords`, `searchRecords` (probed with a lens role chosen) | FR-010, FR-017 |
| B | `tests/security/ring-fencing-surfaces.ts` | Surfaces LS-01 to LS-08 with a lens role chosen, `builtBy: "F-015"`; the interaction form's suggestion rows | FR-010 |
| C | canary sweep (`tests/e2e` app canary sweep) | Repeated with each stakeholder role chosen on LS-01 to LS-08 | Story 2 sc. 3, IT-30 |
| D | `scripts/local-system/served-contracts.ts` | Serve `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml` | P10, FR-017 |
| E | `apps/web/src/shared/shell/browser-marks.ts` | New key `srih.roleLens` in `SESSION_MARK_KEYS`; `readRoleLensMark`, `writeRoleLensMark` | FR-007, ADR-F015-02 |
| F | `design/design-system.md` | §8 and §12.5 gain `RoleLens` and `AiSuggestedMark` ("Built by F-015"); §10's line "role filter pills arrive with F-015" is changed to point to OI-F015-02 (Home has no pills in F-015) | P21, design §13 rule 2 |

**Tests**: `npm run probe` (all doors), `tests/security/ring-fencing-pack.test.ts`, the canary sweep spec,
`tests/system/door-inventory.test.ts`, `tests/unit/browser-marks.test.ts` (sign-out clears `srih.roleLens`).
