# Run book — F-015 role lens and role suggestions

**Ready for review.** For a developer, tester or operator, in simulated mode only. No tenant, no internet, no deploy.
Source: `specs/015-role-lens/` (spec, plan, `contracts/`, `quickstart.md`) and the code under `services/bff/src/role-lens/`,
`services/bff/src/api/role-lens-doors.ts`, `apps/web/src/shared/role-lens/`, `apps/web/src/features/interactions/`.

## 1. Start it

```sh
npm run start:local
```

The lens starts with everything else (F-013's run book, section 1). It shows under the header of a person's page and an
organisation's page, above every list of the six record types and on the restore list. The choice is a session mark: it
is kept while the user moves between pages and cleared at sign-out. The three new doors are all reads:

| Door | Path | What it gives |
|---|---|---|
| `getRoleLensChoices` | `GET /api/v1/role-lens/choices` | the roles on offer, internal and external; a retired role only when a link the user may open holds it, or the user chose it |
| `listLinkedRecords` | `GET /api/v1/register/{people|organisations}/{id}/linked-records` | the linked lists and tiles for a person or organisation with a role chosen |
| `listRoleSuggestions` | `GET /api/v1/interactions/{id}/role-suggestions` | the pending role suggestions of a draft the user owns, at most 19, with `more` when others wait |

The lens is an extra condition on list doors (`getTimeline`, `listRemovedInteractions`, `listRecords`, `searchRecords`): a record opens
by its id whatever role was chosen. Suggestions are decided with the save of the draft (`updateInteraction`, with `suggestion`
on a kept row and `rejectedSuggestions`), and `confirmInteraction` refuses a draft with a person who has no role.

## 2. What each refusal means

| Reply | Meaning | What to do |
|---|---|---|
| 400 naming `externalRole`, `internalRole` or `lens` | a role id that is not a uuid, is of the other side, or a second unknown parameter | send a role the choices door offered |
| 404 on a person, organisation or draft | missing, hidden from this user, or another user's draft: one body for all three, on purpose | none; the log is the only place to tell them apart |
| 400 on `people`, "Every person needs a role. Choose a role or remove: …" (W-19) | a shown suggestion was left undecided | choose a role, confirm, or remove each |
| 400 on `people` and nothing else | a suggestion id that is not shown for this draft, one id on two rows, or an id both kept and rejected | reload the form; the form never sends these |
| 400 from confirm, "Each person needs a role before you can confirm. Add the missing roles." (W-20) | a visible role-less link, a hidden role-less link (the store's yes or no), or a pending suggestion: one sentence for all three | add the roles |
| 503 `outcome_unknown` on a save | the save may have been made and its reply lost, or it was sent again and its suggestions are already decided | reload the draft and look |
| 503 `unavailable`, 429 `throttled` | the store is down, slow or throttled | try again (W-10, W-18) |

## 3. Monitoring and support by request id

Every reply carries `X-Request-Id`. Search the backend's lines and F-006's access log for that id. A save that decides
suggestions is one `edit` entry of the interaction with the acting user, and each outcome row holds `user` and `time` set by
the backend. A confirm's hidden-links question is its own `read` entry on the links. No line holds a person's name or a
suggestion's person. **No new alert is added** (plan "Cost, run and support impact"): the existing store-failure alerts cover it.

## 4. Roll back

Revert the F-015 merge. The lens, the three doors and the lens inputs go, and F-016's interaction contract returns to 1.0.0.
The `suggestedPerson` column on the suggestion table **stays in the store**: F-016's code never reads it, so it is harmless and
needs no data migration. To rebuild the synthetic pack of this feature, run `npm run generate` (pack 2.21.0 at this merge; the
plan said 2.12.0, which later features have moved past).

## 5. Known limits (read before G5)

- Thirteen list doors of other features take no lens yet and are named in `LENS_PENDING_DOORS` (decision for a person, SC-005).
- The documents list on a person's page and the "Roles across linked records" chips do not narrow with the lens.
- `getRoleLensChoices` reads one draft-owner record for each link of a retired role the reader returns (7 on the Local pack, 10 store
  calls in all); the plan's first budget of 2 was wrong and is corrected in `nfr-verification-plan.md`.
- The scope-change action has no route until F-049.
- RS-31 and the hidden role-less question are proved on the mock only; see `evidence/sandbox-handoff.md`.

## 6. Check it works

```sh
npm test -- --config vitest.role-lens-offline.config.ts
npm run probe
npm run test:e2e:shots-role-lens
```
