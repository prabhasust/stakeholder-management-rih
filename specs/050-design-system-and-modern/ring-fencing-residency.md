# Ring-fencing and residency assessment (D14): F-050 — draft for the compliance owner and security lead

**Status**: Draft. Early warning from mocks; evidence for access rules comes from real services (P18).

## New or changed surfaces

| Surface | How a record reaches it | Access decision | Sensitivity shown | Test |
|---|---|---|---|---|
| Hover preview card (person, organisation) | F-014 `getPersonRecord` / `getOrganisationRecord` with `view=card`, as the user | F-006 decide + read sequence; 404 one body; masked fields; nearest visible organisation; access-log entry for restricted | Trust strip (a) | TS-06, TS-07 (probe), TS-13 |
| Quick-view drawer | The owning feature's existing read door | Same as the door | Trust strip | TS-14 (style guide); owning features |
| Trust strip on every record view | `trust` on existing replies | No new read; phrase from a setting; no scope code returned | Yes | TS-05 |
| Command bar record actions | `allowedActions` of the record already on screen | Server decides every action again | n/a | TS-18 |
| Organisation chart view | F-014 `getOrganisationTree` reply (unchanged) | F-014 FR-020: hidden levels removed with no gap | n/a | TS-13 (hidden-level case) |
| Style guide | Generated synthetic sample, same origin | Not a record surface; not in live mode | Sample trust strips | TS-15, TS-11 |
| Conversation list, feed cards | Later features' doors (F-016, F-018, F-024, F-035) | Owning feature (FE-19) | Yes | Their tests; style guide here |

**Ring-fencing test pack**: add the preview card (`view=card`) for each seeded user and each sensitivity × ring-fence
case of FR-050 to the access probe's door registry (`x-srih-access-probe: records-interface`, already on both doors).

**Fail closed (P7)**: the trust phrase falls back to the fixed sentence for any unknown or missing pair; the phrase is
words only. An unreadable sensitivity is already `restricted` (F-008). The style-guide route fails closed on any mode
other than `simulated` or `sandbox`.

## Residency

| Component | Location | In Australia? |
|---|---|---|
| Web app static assets (CSS, lazy chunk) | Same hosting as F-010/F-011 (Australian region per F-011) | Yes (as F-011) |
| Backend trust facts and card view | Backend-for-frontend (F-011 hosting) | Yes (as F-011) |
| Record reads | SYS-006 Dataverse via CON-08 (records mock in simulated mode) | Yes (client environment; REG-002 as F-014) |
| Pack, sample, answer key | Developer workstation and CI runner | Not hub data (synthetic) |

No new region, service, SaaS product or model.

**Confirmation needed**: the compliance owner and security lead confirm that the preview card adds no new access path
(it is a narrower view of an existing door). Open item OI-F050-05, due at G3 (in the G3 approval record).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/050-design-system-and-modern/spec.md` | G2-approved | `4a1df4f60cc9` |
| `.specify/memory/constitution.md` | 1.4.0 (P7, P9, P18) | `973481983343` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.0.0 | `122511091703` |
| `governance/semantics/integration-catalogue.yaml` | as in repo | `1b2e5801a998` |
