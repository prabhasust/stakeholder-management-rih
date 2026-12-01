# Constitution Amendment Notes — F-012 Replanning

**Ready for review.** **Decision:** No constitution amendment. The constitution stays at 1.1.0.

## Evidence reviewed

- `specs/012-background-service-and-scheduled/spec.md`
- `specs/012-background-service-and-scheduled/plan.md`
- `specs/012-background-service-and-scheduled/tasks.md`
- `specs/012-background-service-and-scheduled/analysis.md`
- `specs/012-background-service-and-scheduled/implementation-notes.md`

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-012? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | No | `tasks.md` has no `## Phase N: Convergence` section. The analysis found 0 critical findings after tasks feedback 1, and all of its findings are about this feature only (C1 base branch, H1 caller-verifier `kind`, M and L wording and citations) |
| A decision every later feature must follow | Not at constitution level | See "Candidates looked at" below |
| A principle that proved wrong or unworkable | No | P10, P11, P18, P19 and P20 were applied as written; see below |

## Candidates looked at and why each is not an amendment

1. **Hold-aside and P20 (no copies of business records).** A held-aside item keeps its content
   with no time limit (D-Q5), which would copy business records. F-012 handles this as a G4
   condition: no business job may use hold-aside until DEC-F012-02 closes at F-011 G3
   (`analysis.md` H2, `implementation-notes.md` T095). P20 already states the rule, and the
   condition puts it into effect. Nothing in the constitution is missing or wrong.
2. **Test stand-ins under `tests/stand-ins/` (caller verifier, role check, elevation, hub-user
   list, CON-13 and audit-log doubles).** Later features will use them until F-004, F-006 and
   F-008 replace them. P18 ("Mocks never ship to a client") and Article 2.5 (name the control)
   already cover them. The control that is missing is a `.dependency-cruiser.cjs` rule
   `product-code-never-imports-stand-ins`. That file is owned by a person, and adding the rule
   is a control change, not a principle. **PROPOSAL** for a person: add the rule. Until then
   `tests/security/mock-boundary.test.ts` is the check.
3. **Tests that passed on earlier code (US2: 8 tests, US3: 4, T057, T085).** P10 asks for a
   failing test before a *behaviour change*. These tests covered behaviour that earlier code
   already had, and the implementation notes name each one. P10 worked as written, so no change
   is needed.
4. **Shared conventions from the build** (ten ports, payload-free run history and logs through
   `safe-log.ts`, the five-field support alert, the recipient guard). These are F-012 design
   choices. ADRs 001 to 004 (proposed) and `docs/architecture/architecture.md` record them. P8,
   P17 and P19 already cover the rules behind them. They do not need a principle of their own.
5. **Evidence that is Inferred, not proved (durable restart, NFR-AVL-12), and evidence that only
   sandbox mode can give (real request limit, DEC-F012-01).** P11 and P18 already expect this
   evidence to come later. It stays open at F-011 and in sandbox mode, as these notes record.

## Outcome

The default no-change outcome applies. `.specify/memory/constitution.md` and
`governance/packs/constitution/constitution.draft.md` are unchanged and byte-identical
(SHA-256 `9d434b4e4a81…`). No MUST was loosened, and the mission and tech stack are unchanged.
No file under `specs/` was touched.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/packs/constitution/constitution.draft.md` | 1.1.0 | `9d434b4e4a81` |
| `specs/012-background-service-and-scheduled/spec.md` | G2/G3-approved | `c5c7fc6d6cfa` |
| `specs/012-background-service-and-scheduled/plan.md` | G3, OI-01 line updated | `886534b096d6` |
| `specs/012-background-service-and-scheduled/tasks.md` | after implement (ticks) | `fbcd122761e5` |
| `specs/012-background-service-and-scheduled/analysis.md` | re-run after tasks feedback 1 | `4dd7e9739413` |
| `specs/012-background-service-and-scheduled/implementation-notes.md` | after implement | `b7093ec15a8b` |
