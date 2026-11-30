# Threat Model

## Scope

F-001 crosses only developer-workstation and CI-runner boundaries. No hub record or external system is part of the feature.

| ID | Element | Threat | Likelihood | Impact | Control | Test/evidence | Owner |
|---|---|---|---|---|---|---|---|
| TM-001 | Local commands | A secret or tenant credential is required | Low | High | Commands have no credentials or identity requirements | Credential-free start test | Tech lead |
| TM-002 | Pipeline | A branch push or PR update bypasses checks | Low | High | Explicit push and pull-request triggers | Pipeline configuration test | Tech lead |
| TM-003 | Placeholders | Mock code ships | Low | Medium | Production code never imports mocks | Dependency-cruiser rule | Architect |
| TM-004 | Import graph | Boundary or circular rules break | Low | Medium | Existing dependency-cruiser rules | Dependency-cruiser check | Architect |
| TM-005 | Repository | Real data or domains enter fixtures | Low | High | Synthetic-only data rule and secret scan | Gitleaks review | Security lead |
| TM-006 | Pipeline | A failed check appears successful | Low | High | Independent jobs and non-zero exits | Pipeline result test | QA lead |
| TM-007 | Pipeline/merge protection | A cancelled, skipped, timed-out or unable-to-start check permits merge | Low | High | Required checks reject every non-success status; no merge bypass | Branch protection and pipeline status test | Security lead |
| TM-008 | Fork/untrusted branch | A fork workflow receives secrets or writes to the repository | Low | High | Read-only, secret-free fork jobs; no deployment or privileged token | Fork pull-request workflow test | Security lead |

No privacy or AI threat applies.

## F-001 implementation evidence

**Observed:** The foundation scan and synthetic-data tests pass. The implementation contains no credential assignment or business fixture. The proposed workflow has read-only repository permissions and independent quality jobs.

## Residual risk

Draft only. Security lead acceptance is required at G3.
