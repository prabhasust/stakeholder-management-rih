# Run book — F-050 design system and a modern look

**Ready for review.** For a developer, tester or operator, in simulated mode only. No tenant, no internet, no deploy.
Source: `specs/050-design-system-and-modern/` (spec, plan, `contracts/`, `quickstart.md`) and the code under
`packages/design-tokens/`, `apps/web/src/shared/` and `apps/web/src/features/style-guide/`.

## 1. What it does

- **The theme.** Three tiers of tokens (base, semantic, component) in `packages/design-tokens/`. The web app writes the
  semantic and component tokens on the page as custom properties (`apps/web/src/shared/theme/apply-tokens.ts`). Three value sets
  exist: light, dark and contrast. Every screen reads tokens only; no screen writes its own colour, size or time. A base
  token is never a custom property.
- **The trust strip.** One line under a record's name, in the same order everywhere: how sensitive it is, who can see it, where
  it came from and whether a person has checked it (and "Unverified" while it is). The words for "who can see it" come from
  the backend-only profile setting `trustStrip.whoCanSee` (12 rows, one per ring fence and sensitivity). The browser never
  receives the setting; it receives the words for each record.
- **The hover preview card.** Resting on a person or organisation name for 400 ms, or focusing it, opens a small card. It asks
  for the card view (`?view=card`) once per opening, through the same door and the same access decision as the full record.
- **The style guide.** `/design-system` shows every token, primitive and pattern from synthetic sample content. It is shown
  only when the web mode is `simulated` or `sandbox`.

## 2. Change a brand with a profile

A brand is a set of overrides in the environment profile (`tokenOverrides`), never a code change. The model is
`tests/fixtures/environment-profiles/second-brand.json`. Only colour tokens and the few non-colour tokens in
`packages/design-tokens/tokens.ts` (`SAFE_VALUE`) may be overridden; a value with `url()`, `;` or any other character outside
those rules is refused and the package value stays (threat T-01). After a change run `npm run tokens:contrast` (section 3).

Check the brand on the screens: `npm run test:e2e:second-brand` runs the brand-switch and colour-signal specs against the second brand.

## 3. Read the contrast report

```sh
npm run tokens:contrast
```

It writes `test-results/contrast-report.json` (package sets) and, for a profile, a report for that profile's overrides. Each row
is one text or meaning-colour pair in one set: the two token names, the ratio and the least ratio it must meet. A row under its
ratio fails the run. Fix it by changing the base value (the semantic names stay as they are), not by loosening the ratio.

## 4. If something is wrong

| What you see | What to check |
|---|---|
| `/design-system` shows "can't find that page" | The web mode is not `simulated` or `sandbox` (the profile's `mode`), which is the intended result in live, missing or misspelt mode |
| `/design-system` asks for a sign-in only | In any mode other than `simulated` the sign-in client fails closed against the mocks (F-010): this is not a fault of the page |
| A trust strip shows "Only people with access to these records can see this." | The profile's `trustStrip.whoCanSee` has no row for the record's ring fence and sensitivity, or the row was refused by the loader (a ring-fence code or the word "scope" in it). The fallback phrase is the fail-closed one; fix the profile |
| A page is not themed | Run `npm run lint`: the token-use check lists each colour, length or time written outside a token |
| Compact density leaves a target under 32 by 32 px | `tests/e2e/design-motion-density.spec.ts` names the element |

## 5. Run list for F-050

```sh
npm run build && npm test && npm run lint && npm run type-check
npm run test:e2e                      # all browser specs, simulated
npm run test:e2e:mode-live            # style guide refused in live mode
npm run test:e2e:mode-sandbox         # also :mode-missing and :mode-unrecognised
npm run test:e2e:second-brand
npm run test:perf:themed              # about 25 minutes
npm test -- tests/performance/bundle-size.test.ts
DESIGN_SHOTS=after npm run test:e2e -- design-screenshots design-patterns-screenshots
```

## 6. Roll back

Revert the merge. Then restore the F-010, F-013 and F-014 contract files from commit `50ae1a1`, remove the `trustStrip`
block and the new colour overrides from every profile (the schema goes back to 1.3.0), and regenerate synthetic pack 2.6.0.
There is no data migration and no service was added, so no monitoring or alert is added or removed.
