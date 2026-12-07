# Independent review: plan gate

Pass: 2

Blocking findings: 2

Reviewed against `prompts/independent-review.md`, E02, E03 and `prompts/author-self-check.md` (plan and checklist section). **Observed** = I ran or read it in this session; **Inferred** = I reasoned it.

**First item: what changed in the spec since G2.** `check_gate.py --gate G2 --no-chain` reports G2 **STALE** (**Observed**): `spec.md` changed after approval. The change is large and is the product owner's decision of 7 Dec 2026 (`checklists/spec-changes.md`, 15 rows). The title is now "Theme across every screen". Stories 1 to 6 and their requirements moved out (`review/moved-out.md`). Story 0 grew to 19 scenarios, and FR-046 to FR-058 are new. FR-041, FR-044, FR-045 and FR-036 are amended, and FR-032 records the sentence-case decision. The spec hash `4c5c8f30f3dc…` matches the G3 pack (**Observed**). The person re-approves G2 together with this gate. The baseline check passes (**Observed**).

## Earlier findings (pass 1)
| Pass-1 finding | Status |
|---|---|
| Capitals against sentence case, record the owner decision | Fixed. The plan has an "Owner decisions" table, and OI-F051-01 is closed |
| TS-08 and T-51-02 against the contract on a refused read | Fixed. One rule in `data-model.md` §2.2, `families-ui.md` §5.1, TS-08 and T-51-02 |
| `HomeCardItem.trust` supplied by the registering feature | Fixed. `trust` comes from the reply, and an item without it is dropped (T-51-04, TS-08) |
| Answer-key `kind` not tied to `expected` | Fixed. `allOf` with `if/then` per kind (**Observed** in the schema). TS-01 tests one bad case per kind |
| "Not machine-parsed" wording | Fixed. The ajv compile is TS-01 |
| Phone-width search entry | Fixed. `families-ui.md` §4.2, R-07 and TS-05 at 375 px |
| `setup-plan.sh` note, G2 conditions | Kept. Nothing to fix |

## Blocking
- `contracts/families-ui.md` §2 and `data-model.md` §1, against `architecture/CR-F051-01-token-contract-2-1-0.md` (pair list): the plan's own contrast pairs fail on the target's default colours, and the plan does not say which side gives way. **Inferred** by hand from the WCAG formula, and the build task would show it.
  - The header accent `#EF9F27` and the risk strip `#EF9F27` on white give about 2.2:1. CR-F051-01 requires 3:1 for "header accent on header background" and for "each of the four strips on card".
  - The group title `#9FE1CB` on the sidebar `#0F6E56` gives about 4.2:1. CR-F051-01 requires text of 4.5:1 for "group title on sidebar background".
  - TS-03 and the build fail on any failing pair. FR-047 and the owner's decision require the amber line and the target look. The implementer would have to choose between them, which is a decision for a person.
  - Fix: decide in the plan. For example, treat the accent line and the strips as decorative, because each strip already carries an icon and a word (C-7), and remove them from the 3:1 pair list, saying so. Or give darker light-set values for the amber. Also set the group title colour or size so it reaches 4.5:1. Record whichever is chosen as an A-12 deviation from the target.
- `contracts/families-ui.md` §2 ("Risk grid") and `data-model.md` §2.2 (`band`), against FR-055 and the target: the plan maps the middle band to `color.status.steady`. In `packages/design-tokens/base.ts:29` that is slate `#546E7A`, not amber. The amber meaning colour is `color.status.cooling` (`#B26A00`, line 30). The contract text says "green, amber, red", but the tokens would draw green, slate and red, which does not match the target. Fix: name `color.status.cooling` for the middle band, and add the white-count pair on it to the contrast pairs. Check that pair against 4.5:1, or state that the count is large text (3:1).

## Worth fixing
- `contracts/families-ui.md` §2 says the page title is `font.size.title.1` (24px). `packages/design-tokens/tokens.ts:68` has `title.1` at 28px (**Observed**). R-03 says "to confirm when built", but CR-F051-01 does not list the change. Changing `title.1` also moves every other use. Fix: add the change to the CR table, or define a new page-title size token.
- `architecture/ADR-F051-03` Consequences says the threat model "gains T-51-16 and T-51-17". T-51-16 is the header-control threat, and T-51-17 does not exist. The count-read threats are T-51-01, -05 to -08. Fix: correct the sentence.
- DEC-F051-14 (the counting method) is open until G4, but phase-1 tasks 12 and 13, TS-09 and `families-ui.md` §6.2 already assume a "503 at the cap". This is allowed, because it has an owner and a gate and is not marked as satisfied. The risk is a test written for a method that is then not used. Fix: write TS-09's cap case so it applies only to the page-walk method, or settle the method at G3.
- FR-046 in the feedback says an icon "from the icon set already in the web app". The existing `Icon` draws text characters (R-05). The plan adds 22 inline outline paths. This is the cheapest option and adds no package, but it departs from the wording. It is listed as OI-F051-10 for G3 and is in the table below.
- `ring-fencing-residency.md`: D14 for the new count door is confirmed only as an interim default, with the compliance owner due at G5. That is after the door is built. This follows the coordinator's instruction. The approver should know that the access evidence comes from person-run sandbox mode (T-51 residual risks).

### Assumed defaults for the approver (confirmed by approving)
| Item | Default in the plan | Note |
|---|---|---|
| OI-F051-02 | Moved-out stories go to F-021, F-022, F-023, F-035, F-016 and the feature named for record search | Hand-off only. The receiving features have not agreed |
| OI-F051-04 and -05 | D14 confirmed; REG-004 not engaged (interim) | Compliance owner at G5 |
| OI-F051-06 | Pack version is the next free minor at build time | The schema pattern allows 2.0 to 2.19 |
| OI-F051-07 | Add glossary terms (Home card, type strip, design target) | Glossary is human-owned |
| OI-F051-09 | Sign-in mark letter from `appName`, else "S" | Tech lead at G4 |
| OI-F051-10 | Outline icons as inline paths, with no package | G3 |
| OI-F051-11 | Keep one quiet Home help line, which the target does not draw | Coordinator at the phase-1 review |
| DEC-F051-14 | Aggregate as the user, else a capped page walk with 503 above the cap | Tech lead at G4 |

## Checked and found sound
- **E02-1 requirement map**: every kept FR (016, 021, 024 to 027, 029 to 058), NFR-001 to -003 and SC-006 to -008 and -010 to -020 maps to a component and a TS. Moved ids are listed with their new owner.
- **40-task cap**: the table has 38 tasks, numbered 1 to 38 (**Observed**). Phase 1 is tasks 1 to 18 and ends with a stop (SC-015). Tests come before builds throughout.
- **E02-2 and E02-11**: P1 to P20 each have a `GTE-` control or "none in catalogue", with evidence. Open items are shown as open. Architecture §14 has context, containers, flows and sequences with failure paths (**Observed**).
- **E02-3, -10, -7, -8, -9**: no new package, font or service. One new read-only door, with ADR-F051-03 and CR-F051-04. It has the list door's access rule and probe, it is one request per visit, and it is not a direct call. Everything runs in the F-011 region.
- **E02-4**: cost is zero with reasons and an owner, and rollback is a revert of the merge.
- **E03**: STRIDE T-51-01 to -16 and LINDDUN P-51-01 to -04 each have a control and a pass or fail test. They cover the count read's access rule, existence leaks, refusal text, trust spoofing, the quiet SIMULATED DATA tag (T-51-10), the session mark and the profile override. The browser holds no secret or token, and no service identity is added.
- **Contracts**: the count door lists 400, 401, 403, 429 with `Retry-After`, 503 and the error body, with `additionalProperties: false` and a sum rule. Both schemas parse as JSON. The tile, row and `factKey` spellings agree across the plan, data model and contracts.
- **Hashes**: the spec, `plan.md`, `design/target.html` and `plan-feedback-1.md` match the pack and the recorded 12-character hashes (**Observed**).
- **Human-owned files**: the run changed only `docs/architecture/architecture.md` (the §14 proposal), files under `specs/` and the packs. `AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/harness`, `governance/standards` and `governance/baseline` show no change.
