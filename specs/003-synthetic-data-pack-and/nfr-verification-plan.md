# F-003 NFR Verification Plan

| NFR ID | Target | How verified | Environment | When | Evidence | Owner |
|---|---|---|---|---|---|---|
| NFR-001 | Identical rebuild from fixed configuration and seed | Byte comparison and repeatability test | CI, no tenant | Every change | NFR-001 test report | QA |
| NFR-002 | 100% synthetic pack and seed content | Safety scan and prohibited-data test | CI | Every change | Safety report | Security lead |
| NFR-003 | Seeds are simulation-only | Build-package boundary check and deployment scan | CI / release review | G5/G7 | Packaging evidence | Tech lead |
| NFR-SEC-D07 | No production data or real people | Synthetic-data scan | CI | Every change | Data scan | Security lead |
| NFR-INT-10 | No mock ships or real data deploys | Dependency-cruiser and release artifact check | CI/release | G5/G7 | Layering report | Architect |
| NFR-INT-11 | Mock evidence is not real-access evidence | Review-only label in test reports | N/A | G6/G7 | Gate evidence | QA lead |
| NFR-AI-07 | At least 60 agreed assistant questions and sources | Answer-key schema and count test | CI | Every change | Question-set report | AI owner |

No UI is added by F-003. WCAG verification is not applicable; repository JSON and build-time generator
output are not user-interface surfaces.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| NFR Specification | v1.5 | `aa7beebf95af` |
