# F-048 Threat Model (D04)

**Status:** draft for the security lead (held by the product owner under WVR-001) at G3. Builds on F-003
`threat-model.md` (TM-001 to TM-007 still apply).

## Scope and trust boundaries

| ID | Boundary | Crosses it |
|---|---|---|
| B1 | Repository → generator | Committed inputs: config, cast plan, name lists, content, test list, probes, table |
| B2 | Person's machine → generator | A supplied office-holder list (real people's published names), in memory only |
| B3 | Generator → repository | Committed outputs, test list only: pack, plants, report, seeds, answer key |
| B4 | Generator → supplied-list output folder | Outputs of a supplied-list build, outside any checkout |
| B5 | Repository → F-002 mock suite | Seeds loaded on loopback (smoke start) |
| B6 | Build-time writer → repository | Static content written under WVR-002, reviewed before use |

## Security threats per element (STRIDE)

Each test names its pass and fail criteria. Test IDs are in `test-strategy.md`.

| ID | Element | STRIDE | Threat | Control | Test: pass / fail |
|---|---|---|---|---|---|
| TM-F048-01 | Supplied-list reader, outputs, console (B2, B4) | Information disclosure | A supplied-list name or rejected candidate is written to the pack, a seed, the report, standard output or error, a temporary file, a cache or a snapshot | The list is only in memory. The report and pack hold counts, date and identifier only. Errors are reason codes and line numbers. The top-level handler prints `unexpected-error` with no message or stack when a supplied list is in use. No temporary file is created | TS-15. **Pass:** 0 stand-in names and 0 rejected candidates in the output folder, captured standard output and error, new files in the system temporary folder, and `git status --porcelain` / `git diff` of the checkout before and after. **Fail:** any one found, or any change to the working tree |
| TM-F048-02 | Supplied-list reader (B2) | Tampering / information disclosure | A supplied list is placed in the repository and committed, or used in the pipeline | Resolve symbolic links first, then refuse a path whose real path has any `.git` ancestor. Refuse when `CI`, `GITHUB_ACTIONS` or `TF_BUILD` is set. Checks run before the file is opened | TS-20. **Pass:** exit 1 with `supplied-list-inside-checkout` / `supplied-list-in-pipeline`, including for a symbolic link from outside into a checkout; no file opened (spy on the read), nothing written. **Fail:** any pack, any read of the file, a link that gets through, or a fallback to the test list |
| TM-F048-03 | Pack screening record (B3) | Spoofing / repudiation | A pack claims to be cleared for a client showcase | Schema `clearedForClientShowcase: const false`; no argument, setting or variable can change it | TS-17. **Pass:** the structural check refuses a pack with `true`; a search of the CLI and config finds no clearing option. **Fail:** any build writes `true` or accepts an option to |
| TM-F048-04 | Test list fixture (B1) | Information disclosure | A real office-holder's name is committed, or a name is paired with a real organisation under the label office-holder | Every entry names the one fictional test organisation; a marker line is required; entries are invented and reviewed under WVR-002 | TS-14. **Pass:** every entry's organisation is the fictional one, none matches an `officialName` or `shortName` in `organisations.json`, and the marker is present. **Fail:** any other organisation or a missing marker. The invented-only property is a human review (review-only control) |
| TM-F048-05 | Reconciliation (B1) | Tampering | Targets are changed outside the table, or the check is weakened so a drifted pack passes | One table owned by the test lead (CODEOWNERS is human-set); the static test proves no other target source; mutation tests | TS-05 and TS-06. **Pass:** each mutated row fails naming the value; restoring it passes. **Fail:** any mutation still passes |
| TM-F048-06 | Generator (B3) | Tampering / denial of service | A partial build overwrites good committed outputs | Everything is built in memory and written only after every check passes | TS-20. **Pass:** after a refused build, `git diff` of `data/synthetic/` is empty. **Fail:** any change |
| TM-F048-07 | Supplied-list reader (B2) | Denial of service | A huge or malformed list exhausts memory or crashes with content in the trace | 5 MiB, 20,000-entry and 512-character limits; a strict two-column reader; codes only | TS-20. **Pass:** an oversized stand-in gives `supplied-list-unreadable`; a bad line gives `supplied-list-line-invalid line <n>` without its content. **Fail:** a crash, a trace, or content in the output |
| TM-F048-08 | Screening record and report (B4) | Information disclosure | The list identifier, or a count of rejections for each form, lets someone confirm guesses about a short list | Hash of the whole file; shown only in supplied-list outputs, outside the repository. The supplied-list report and record carry **one total of rejections**, never a count for each reason or form (decision D-G3-5) | TS-18 and TS-19. **Pass:** a supplied-list report has `rejectedTotal` and no per-reason or per-form count; the identifier holds no name. **Fail:** any per-reason or per-form count. Residual risk for a very short list (the identifier) is for the security lead at G3 |
| TM-F048-09 | Pipeline guard (B2) | Elevation of privilege | A person unsets the pipeline variables to use a real list in a shared or hosted environment | **Review-only control:** D-Q7 "own machine only" cannot be enforced by code. The variable check guards against accident only | Not testable as a security control. Recorded as residual; DEC-05 |
| TM-F048-10 | Seeds and mock suite (B5) | Tampering | A seed from another pack version is loaded | Reconciliation and `--smoke` refuse a seed whose `packVersion` differs. The F-002 loader gap is DEC-06 | TS-07 and NV-01. **Pass:** a seed with version `9.9.9` fails reconciliation and the smoke start. **Fail:** it loads |
| TM-F048-11 | Seeds (B5) | Information disclosure | Restricted or opinion content reaches a wider-backend seed other than as a filter plant | Routing R6 and R7; the reconciliation placement check | TS-02. **Pass:** in SYS-016, SYS-017 and SYS-026, every record that is restricted or has a sentiment is a listed filter plant. **Fail:** any other such record |
| TM-F048-12 | Canaries (B3, B5) | Information disclosure | A canary appears outside its planted item, so leak tests give false results | Placement rule; scan of every generated file | TS-02. **Pass:** each phrase occurs only in its item and that item's seed records. **Fail:** any other occurrence |
| TM-F048-13 | Build-time writer content (B6) | Tampering | Injected instructions in source text change written content, or content states a real decision | F-003 controls (TM-005); procedural phrase banks (SYN-SAF-03, SYN-SAF-04); human review before use | F-003 E09 cases still apply. **Pass:** the decision-word check (`validateVoiceAndDecisions`) finds none outside planted traps. **Fail:** any |
| TM-F048-14 | Smoke start (B5) | Information disclosure | The local start reaches a Microsoft or other external host | Loopback only; no tenant credential exists | NV-01. **Pass:** the guard on `net.connect` and `dns.lookup` records 0 non-loopback attempts. **Fail:** any attempt |

## Privacy threats for the new data flow (LINDDUN)

Flow F1: supplied list file → generator memory → screening outcomes → supplied-list outputs (counts, date, identifier).

| ID | LINDDUN | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| LT-F048-01 | Identifying | A rejected candidate shows a real person's name was on the list (Edge case 1) | Rejected candidates never written or printed with a supplied list | TS-15 (as TM-F048-01) |
| LT-F048-02 | Linking | Comparing a supplied-list build with a test-list build shows which candidates were rejected | Reduced, not removed: the supplied-list report holds one total of rejections and no count for each form (D-G3-5), so a comparison reveals less. The full question stays open as OI-01, decided at F-036 (D-Q9). Not marked satisfied | TS-18 for the reduction. None for OI-01 in F-048 |
| LT-F048-03 | Detecting | The presence of a supplied-list pack shows that real screening was done, and when | Expected and wanted (FR-019); outputs stay on the designer's machine | TS-19 checks the date and identifier only |
| LT-F048-04 | Data disclosure | The list is copied to a temporary file, cache, editor backup or test snapshot | No temporary file; no snapshot test uses supplied data; the build reads the file once | TS-15 checks the temporary folder and Vitest snapshot files |
| LT-F048-05 | Unawareness / non-compliance | Real names are processed without an assessment | `privacy-assessment.md` drafted; the compliance owner decides (DEC-10) | Gate evidence, not a test |
| LT-F048-06 | Non-compliance | Invented sentiment about invented people grows from 18 items to 150 interactions | F-003 controls: invented people only, professional language (SYN-SAF-08) | NV-02 synthetic-only scan |

## Residual risk

The security lead and compliance owner (both the product owner under WVR-001) decide at G3 whether to accept:

- TM-F048-08: a short list could be guessed from its identifier (the per-form counts are removed by D-G3-5);
- TM-F048-09: the pipeline guard is accident-only;
- LT-F048-02: OI-01 is open until F-036.

Mock results are early warning, never proof of access enforcement (P18).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/003-synthetic-data-pack-and/threat-model.md` | F-003 | `d0ddf71d3dfb` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 2026-12-01 | `8becd454d0de` |
