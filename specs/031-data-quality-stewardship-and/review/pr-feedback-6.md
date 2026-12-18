# pr gate feedback #6

G5 (code) returned for F-031 Data quality, stewardship and weekly digest by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-031), 18 Dec 2026. The owner has now decided the item that held this gate. Apply it and the two small items below; change nothing else.

What the coordinator checked on 7041d0ce82 (Observed):
- T115 is met: tests/system/data-quality-budgets.test.ts passed twice on a quiet laptop; the lead's getDataQualitySummary?view=all answered in 2226 ms and 2241 ms within 40 store calls. The cloud's 3.07 s was a loaded machine. Tick T115 with these numbers, Observed by the coordinator.
- Picture check (test:e2e:shots-data-quality): 31 of 31 picture tests pass on the laptop. But the committed evidence pictures data-quality-mine-reviews-due (dark and contrast, 390) show the list still "Loading" and older summary numbers (83 of 93) where the laptop shows the loaded list (26 of 149). Report: .sdd/review/F-031/pictures-check.md.

OWNER RULING, 18 Dec 2026 (product owner, also tech lead under WVR-001, in chat: "Yes, both"; recorded as DEC-F031-PACK-01, which closes OI-F031-PACK-01):
A. FR-025's counts are measured over F-031's own records (PACK-DQ-*) only.
B. Earlier features' answer keys may gain F-031's new records, and nothing else: a guard proves that, against the base keys, the only differences are F-031's PACK-DQ ids added (and the counts that follow from them). No earlier record is removed, edited or reordered relative to the other earlier records. No earlier record in the pack is changed. The same rule applies to F-030's new records.

What to do:
1. Ruling A: change tests/integration/data-quality-pack.test.ts TS-39 so each FR-025 count is taken over the PACK-DQ records only, with a comment naming DEC-F031-PACK-01. The spec numbers stay (12 with no steward, 14 unverified, and so on); the built PACK-DQ rows must meet them exactly. Do not edit spec.md: FR-025's wording changes at the next spec revision.
2. Ruling B: regenerate the earlier answer keys that F-031's new records reach (register, relationship, role lens, export and the others the failing files read). Add one guard test (for example tests/integration/data-quality-earlier-keys.test.ts, which exists) that compares each regenerated key with the base key and fails on any difference other than added PACK-DQ ids and the counts that follow from them. Update earlier tests only where they hold a fixed number that is now derived from the key (for example exported row counts), with a comment naming DEC-F031-PACK-01. Every security rule stays exactly as it is: the mass-export alert threshold (500), access filtering, sensitivity and the rows left out. If a test checks a threshold by building exactly 500 or 501 rows, keep the threshold and build the rows from the key.
3. Pictures: retake the data-quality evidence pictures on the final data, each on the fully loaded page (no "Loading"), with npm run test:e2e:shots-data-quality.
4. Run data-quality-pack, data-quality-earlier-keys and every earlier file that failed last round alone, then together, and record both. Do not run the whole npm test: the coordinator runs the gate suite and the picture check at the next gate.
5. Restore test-results/ and commit no run output. Keep the per-task commit list for the close-out and the "How to read this change" section matching the final diff.

Carried: OI-F031-DEC01 (notices unbuilt, DEC-F031-01 option A). For the person at G5: the T139 lens reading of F-015 FR-004; fail-first not shown for T007, T008, T043 to T047, T061, T139. For the security reviewer at merge: the CR-F031-03 diff and the register-facts.ts datesOnly change. RS-39 may be renumbered at merge.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.
