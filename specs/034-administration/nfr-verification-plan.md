# NFR verification plan (D05): Administration (F-034)

**Ready for review (G3).** For each NFR the spec cites: how it is met, how it is verified, by whom and when. **Simulated** evidence is early warning only (P18). Real evidence for access rules comes from the sandbox, run by a person.

| NFR | How F-034 meets it | Verification | Evidence type | When |
|---|---|---|---|---|
| NFR-MNT-01 | Reference lists and settings changed in the admin area with no release (FR-001, FR-009) | The scripted admin run (SC-001): T-AREF-02, T-ASET-02 | Simulated test | G5 |
| NFR-CAP-03 | New stakeholder groups and roles by setting (FR-001) | T-AREF-09 | Simulated test | G5 |
| NFR-DAT-08 | Review periods per record type (FR-009) | T-ASET-03 | Simulated test | G5 |
| NFR-ARC-10 | Client values are settings; definitions are product code (ADR-F034-03) | T-ASET-08; architecture review | Review + test | G3, G5 |
| NFR-SEC-A03, NFR-RF-03 | The administrator has configuration and totals only, and access settings stay F-006's | T-AACC-01, T-AACC-03, T-AACC-04 | Simulated test; **real store roles in the sandbox by a person** | G5; sandbox (DEC-F005-02 solution) |
| NFR-SEC-L01 | Every admin action logged with old and new values; `admin.action` sent | T-ALOG-01 to T-ALOG-04 | Simulated test | G5 |
| NFR-PRV-02 | Usage marks minimal and purpose-bound (D12) | T-AUSE-06, T-AUSE-09; D12 decision | Test + compliance decision | G3 (decision), G5 |
| NFR-UX-01, NFR-UX-04, NFR-UX-05 | F-013 and F-050 components; states in words and icons; keyboard | T-AUX-01, T-AUX-02. The independent WCAG audit is F-036 | Simulated test | G5; F-036 |
| NFR-UX-10 | Words that say what to change (`admin-area-ui.md`) | T-AREF-07, T-ASET-04 | Test | G5 |
| NFR-PERF-02 | 95% of admin page loads within 3 s | **Quick check in F-034:** T-ASPD-01 (5 loads per page under 3 s). **The 95% repeated-load run is deferred** to the end-to-end pass before F-036, under the product owner's standing decision of 7 Dec 2026 (WVR-PERF-01, drafted, **not yet recorded** in `governance/decisions/`) | Simulated quick check; the full run is deferred | G5 (quick); end-to-end pass (full) |
| NFR-RF-01, NFR-RF-04 | Every door in the inventory and the probe; five new ring-fencing surfaces | T-APRB-01 | Simulated test | G5 |
| NFR-INT-03 | Idempotency key; decide before replay | T-AACC-05 | Test | G5 |
| NFR-INT-11 | Simulated only; sandbox by a person | — | — | — |
| NFR-SEC-D07 | Synthetic data only; the answer key never loaded | T-APAK-03, T-ADKEY-03 | Test | G5 |

**Not met by F-034, and not claimed:**
- **SC-008's 95% run** (deferred, above).
- **FR-008's last sentence** (G02, DEC-F034-11).
- **Usage-mark retention** (DEC-F034-07).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
