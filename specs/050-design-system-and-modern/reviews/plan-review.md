# Independent review: plan gate

Pass: 1

Blocking findings: 0

Reviewed against E02 (architecture plan) and E03 (security threat), the checks in `prompts/author-self-check.md` for plan and checklist, and `spec.md`. `plan.md`, `research.md`, `data-model.md`, the contracts, ADR-F050-01 to -05, CR-F050-01 to -03, the D04, D05, D07, D11, D12, D13 and D14 documents and architecture §11 were read. Not every line of `research.md`, `design-system-ui.md` or the cost, privacy and NFR documents was read.

## What changed in the spec (first item)
Nothing. `spec.md` hashes to `4a1df4f60cc9`, the G2-approved text. `check_gate.py --gate G2` passes. `checklists/spec-changes.md` says "None", and that matches the file. I relied on the G2 record and did not look for a G2 pack. G3 was not checked, as the review rules require.

## Blocking
None.

## Worth fixing (does not change what gets built unless the approver chooses)
- `contracts/trust-facts.openapi.yaml`, `plan.md` Constitution Check row P5, `checklists/open-items.md`: GTE-ARCH-03 passes only when the contract files "pass lint". The plan says no parser could run and marks P5 **Open**, with TS-01 as the first task. That is honest and I do not count it as blocking. I could not parse the files either, because script runs were refused in this review. The approver should know that G3 is approved with the contracts unparsed. Fix: before approval, someone runs a YAML/JSON parse and `$ref` resolution on the five contract files, or the approver accepts TS-01 as the gate.
- `CR-F050-01.md` part C (loader rules), `data-model.md` §3.1: the loader refuses a phrase that contains "any ring-fence code (case-insensitive)". The codes include `network` and `retail-facing`. Read as a substring match, it refuses ordinary phrases such as "People who work on the network", which are the phrases a client will want. Fix: say it matches whole tokens of the full codes, or refuses only `scope` and the hyphenated codes. Add a passing case to TS-23.
- `ADR-F050-02.md` consequences: it says a reply grows by about 150 bytes. CR-F050-03 adds `trust` to `StakeholderCard`, which F-014 uses as a list row, so a page of rows carries one phrase of up to 200 characters per row. Fix: state the list page size and confirm it stays inside F-014's reply limit, or note that the phrase can be shared at list level.
- `data-model.md` §3.3 and `open-items.md` OI-F050-03: a directory-synced person shows "Not checked by a person". That is truthful and the most restrictive option, but it will read as a warning on every internal person. This is an assumed default, listed in the table below.
- `plan.md` Technical Context and `research.md`: the colour values are proposals checked only at the first build task (R-02, "Residual risks" in the threat model). A pair may fail and force changes to values that the component tokens and screenshots already depend on. The plan says a failing value is changed, never kept. That is acceptable, but the approver should treat the palette as provisional.

## Checked and found sound
- **FR/NFR/SC map to design elements:** the Requirement-to-design map covers FR-001 to FR-063, NFR-001 to NFR-003 and SC-001 to SC-015, each with a verification.
- **Constitution Check:** all 20 principles are listed with GTE controls. Open items (P5, P7 D14, P8 REG-004) are marked Open, not Pass. Principles with no catalogue control say so.
- **Technology and cost:** no new package, service, font or licence. The Simplicity check names the requirement behind every addition. Cost, owner and rollback are stated, with a zero cost explained.
- **Architecture §11:** has context, containers, trust boundaries, flows and three sequences with failure paths. This is a proposed change to the system document and is labelled that way.
- **Backend and access:**
  - The ring fence stays on the server. `trustStrip` is top-level and backend-only, because `shell` is copied to the browser.
  - `view=card` is a parameter on two existing registered doors, not a new door.
  - The card keeps F-006's decision, the 404 body, the access log and the `log_unavailable` fail-closed path.
  - `TrustFacts` has `additionalProperties: false` and holds no person's name.
  - The contract has 400, 401, 403, 404, 429 and 503 on both operations, the security scheme and the rate-limit text.
  - The cross-file `$ref` names exist in F-014's contract: `Id`, `OrganisationRef`, `ReferenceValueRef`, `PersonStatus`, `HubUserRef`, `PersonRecordView`, `OrganisationRecordView` and `StakeholderCard`. The F-006 headers `RequestId`, `NoStore` and `RetryAfter` and the scheme `HubUserToken` exist too. This was checked by grep, not by a parser.
- **Threat model:** 16 STRIDE and 7 LINDDUN threats, each with a control and a pass/fail test. It covers the browser, backend, profile, style guide, generator and storage. There is no secret in the browser, no service identity, and the style guide is fail-closed outside `simulated` and `sandbox`.
- **Changes to merged features:** F-010, F-013 and F-014 contracts change only by CR, and the plan edits none of them before G3. Rollback restores the files from `50ae1a1`.
- **Connectors and calls:** there is no connector or mock change (D11), and the plan lists no direct calls.

## Assumed defaults for the approver (assumed - pending review)
| Item | Default | Contradicts a source? |
|---|---|---|
| OI-F050-03 / DEC-F050-06 | "Not checked by a person" for directory-synced and unverified records | No. It is the most restrictive option |
| OI-F050-01 (P-01) | Primary button in capitals | No. D-01 is accepted |
| OI-F050-02 (P-02) | System font stack | No. No new dependency |
| OI-F050-07 (P-03) | 8 categorical and 5 sequential chart colours | No |
| DEC-F050-01 | Smallest target 32 × 32 px in both densities | No. WCAG 2.1 AA does not require more |

Decisions the approver makes at G3 by approving: OI-F050-05 (D14: the card adds no new access path) and the three change requests. OI-F050-06 (REG-004) is deferred to F-016 / F-035 G3 with an owner.
