# Pending Clarifications: Synthetic Data Pack and Seed Files

**Source**: Both open items were decided in reviewer feedback `spec-feedback-1.md`. These decisions remove both clarification markers and are recorded below as approved product-owner decisions.

## 1. Fictional phone-number ranges

**Question**: Which approved fictional-use phone-number range or ranges may the pack use under SYN-SAF-06?

**Why it matters**: SYN-PPL-02 includes work phone details, while SYN-SAF-06 prohibits real phone numbers and requires ranges set aside for fictional use. Guessing a range could create real contact details. **Source**: Synthetic Data Specification v1.3.

**Approved decision**: The pack uses no phone values until a person records ranges set aside for fictional use in the world facts file, together with the source and the date checked. The phone field is then marked incomplete. The pack must not substitute a real or guessed range.

**Status**: Resolved; no phone range is invented.

**Source**: SYN-PPL-02 and SYN-SAF-06 @ Synthetic Data Specification v1.3; current open item in `spec.md` Edge Cases.

## 2. Reviewer and sign-off for showcase use

**Question**: Who will be the nominated reviewer for real organisation names and storylines, and what confirmation must be recorded before showcase use under SYN-SAF-12?

**Why it matters**: Real organisation names are used with invented content. The baseline requires the nominated reviewer to confirm comfort before the showcase; the reviewer and sign-off evidence are not identified in this feature. **Source**: SYN-SAF-12 @ Synthetic Data Specification v1.3.

**Approved decision**: The pack may be built and used for development and testing now. It is not shown to a client until Evoenergy's nominated reviewer confirms comfort with the organisation names and storylines. The reviewer is still to be named; confirmation is a condition checked at pilot readiness F-036.

**Status**: Resolved; the named reviewer remains open for F-036.

**Source**: SYN-SAF-12 and SYN-PRN-08 @ Synthetic Data Specification v1.3; current open item in `spec.md` Edge Cases.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/clarify-headless.md` | Unversioned | `797df6c20224` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft, 2026-12-01 | `1145773f189c` |
| `specs/003-synthetic-data-pack-and/review/spec-feedback-1.md` | Feedback 1, 2026-12-01 | `0cc3d7f7cc40` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `0b2cf4e2b592` |
