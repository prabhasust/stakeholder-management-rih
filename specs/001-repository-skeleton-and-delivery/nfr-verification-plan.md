# NFR Verification Plan

| NFR ID | Target | How verified | Environment | When | Evidence | Owner |
|---|---|---|---|---|---|---|
| NFR-ARC-03 | Component boundaries exist | Layout and dependency-cruiser review | Local/CI | G3/every PR | Log | Architect |
| NFR-ARC-05 | Changes receive checks | Pipeline trigger test | GitHub runner | Every push/PR | Pipeline run | Tech lead |
| NFR-ARC-06 | Source is version controlled | Git checkout/diff review | Local/CI | G3 | Repository state | Tech lead |
| NFR-MNT-02 | Scope remains minimal | Placeholder scope review | Review | G3 | Plan/spec | Tech lead |
| NFR-SEC-D07 | Tests use synthetic data | Synthetic-data review and scan | Local/CI | G3/every PR | Scan report | Security lead |
| NFR-INT-09 | Tests need no tenant | Credential-free command test | Local/CI | G3/every PR | Command log | QA lead |
| SIM-TEN-08 | Local start is tenant-free | Fresh-checkout start test | Local | G3 | Quickstart result | Developer |
| SIM-ENV-06 | Checks run for every change | Push and PR trigger test | CI | G3 | Pipeline run | QA lead |

## F-001 evidence

**Observed:** Unit and integration tests pass for layout, placeholders, quality commands, tenant-free local start, pipeline triggers/status, merge protection, fork safety, and synthetic data.

**Observed:** The foundation build validates placeholders. Lint and strict type-check pass for the feature-owned TypeScript areas.

**Not applicable:** No production performance, accessibility, report-security, ring-fencing, residency, or external-integration evidence is required because F-001 adds no user surface or runtime business component.
