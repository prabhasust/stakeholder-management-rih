# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02, E03 and the plan items in `prompts/author-self-check.md`, as a later pass: the pass-1 findings first, then what the fixes changed. I read `plan-feedback-1.md`, the changed parts of `plan.md`, `data-model.md`, `threat-model.md`, the OpenAPI file, the answer-key schema, `architecture.md` §32 and the G3 pack. I did not re-read unchanged text.

## First item: what changed in the spec
Nothing in this revise. `plan-feedback-1.md` forbids editing `spec.md`, and the changed-file list has no spec file. I did not re-run the G2 hash check this pass; I rely on pass 1 (**Observed** there: hash matches the G2 record).

## Pass-1 findings
| # | Finding | Status |
|---|---|---|
| 1 | `stewardState` sixth value | **Fixed.** `data-model.md:75` defines `not-stewarded` (internal person, archived record), says six values, and matches the OpenAPI enum (line 537) and the schema (line 105). |
| 2 | `changeDigestChoice` If-Match | **Fixed** by choosing last-write-wins: stated at openapi line 271, recorded as DEC-F031-19 (`plan.md:347`) with the reason. I did not confirm `version` is gone from `DigestChoiceView` (lines 642 to 650 show no `version` in the first properties, which is partial evidence only). |
| 3 | DoS and cost amplification | **Fixed** as T-23 (`threat-model.md:40`), with caps, the 429 and TS-43. See worth-fixing item 1: the test row does not yet say that. |
| 4 | In-memory outbox decision | **Fixed.** DEC-F031-18 (`plan.md:346`) has an owner, a gate, and "durable store before the first sandbox run". |
| 5 | OpenAPI never parsed | **Not fixable in this pass.** G3 pack line 126 reports it honestly as **not run**. My own parse also needed a permission I did not have. TS-01 stays first. Not blocking. |
| 6 | `$ref` into other features | **Fixed** by keeping TS-01 first (`test-strategy.md:27`). |
| 7 | architecture.md §32 label | **Fixed.** Heading now reads "(awaiting G3)" at line 7541. |

## Blocking
None. DEC-F031-01 (CR-F031-01, the FR-016 sentence) stays open for the owner, as `plan-feedback-1.md` directs. It is a decision for the approver, not a defect.

## Worth fixing
1. `test-strategy.md` was not edited. T-23 cites TS-43 and TS-04 with "request above the page cap gets 400" and "burst above the limit gets 429", but TS-43 (line 69) tests only load times and store-call counts, and TS-04 is the no-steward count test (line 30). Also TS-33 (line 59) does not assert last-write-wins as DEC-F031-19 says. `review/impact.md:6` records both as "not edited in this revise". Fix: extend TS-43 with the page-cap 400 and the 429 burst, point T-23 at it instead of TS-04, and add the last-write-wins assertion to TS-33. This changes what gets tested, not what gets built, so it is not blocking.
2. G3 pack line 126: the YAML parse is not run, so contract validity rests on reading only. Run it once with a tool that has the permission, or leave it to TS-01.

## Assumed defaults and decisions for the approver
| Item | Default taken | Note |
|---|---|---|
| DEC-F031-01 / CR-F031-01 | Option A (no no-user read) as the interim, per the feedback | The owner decides A or B. FR-016, SYS-006 and RS-45 untouched. |
| DEC-F031-02 to -17 | Proposal, most restrictive reading | Unchanged. |
| DEC-F031-18 | In-memory outbox, no hosted use until a durable store exists | Owner and gate named. |
| DEC-F031-19 | Last write wins for the digest choice | Only the row's owner writes it. |
| OI-F031-02, -03, -04 | Left open | People's decisions. |

## Checked and found sound
- The rest of pass 1's sound items are untouched by the diff (requirement map, Constitution Check, ADRs, cost, rollback, integration table, processing locations).
- T-23 control is specific, with pass and fail wording and a named budget.
- No change touches `AGENTS.md`, `CLAUDE.md` or other human-owned files in the listed diff.
